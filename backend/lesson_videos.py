"""Install curated YouTube links once. Values are [video ID, start in seconds]."""
import json
from pathlib import Path

BATCH = "uz_lesson_videos_20261230"
EMBED = "https://www.youtube-nocookie.com/embed/"


def install(con):
    install_batch(con, 'ai_lessons_v1', 'ai_videos.json', dedicated=True)
    install_batch(con, BATCH, "uz_videos.json")
    install_batch(con, "web_and_launch_guides_v1", "new_guides.json")
    replace_guides(con, "topic_videos_v1", "topic_videos.json")
    replace_guides(con, "video_repairs_v1", "video_repairs.json")
    replace_guides(con, "extra_matches_v1", "extra_matches.json")


def install_batch(con, batch, filename, dedicated=False):
    # A removed or replaced video must stay that way across cold starts.
    if con.execute("SELECT 1 FROM service_config WHERE k=?", (batch,)).fetchone():
        return
    sources = Path(__file__).with_name(filename).read_text(encoding="utf8")
    con.execute("BEGIN IMMEDIATE")
    try:
        if not con.execute("SELECT 1 FROM service_config WHERE k=?", (batch,)).fetchone():
            if dedicated:
                con.execute("""
                    UPDATE lessons SET data=json_set(data, '$.video', ? || source.value)
                    FROM json_each(?) AS source WHERE lessons.topic=CAST(source.key AS TEXT)
                      AND coalesce(json_extract(data,'$.video'),'')=''
                """, (EMBED, sources))
            else:
                con.execute("""
                UPDATE lessons SET data=json_set(data,
                    '$.video', ? || json_extract(source.value,'$[0]'),
                    '$.guide', json(source.value))
                FROM json_each(?) AS source
                WHERE lessons.topic=CAST(source.key AS TEXT) AND coalesce(json_extract(data,'$.video'),'')=''
            """, (EMBED, sources))
            con.execute("INSERT INTO service_config(k,v) VALUES(?,?)", (batch, "1"))
        con.commit()
    except Exception:
        con.rollback()
        raise


def annotate(lesson):
    guide = lesson.pop("guide", None)
    if isinstance(guide, str):
        guide = json.loads(guide)
    if guide and lesson.get("video") == EMBED + guide[0]:
        lesson["video_start"] = guide[1]
    return lesson

def replace_guides(con, batch, filename):
    # Compare against the exact previous link. Preserve subsequent admin edits and uploads.
    if con.execute("SELECT 1 FROM service_config WHERE k=?", (batch,)).fetchone():
        return
    changes = json.loads(Path(__file__).with_name(filename).read_text(encoding="utf8"))
    rows = {k: [EMBED + old, EMBED + new] for k, (old, new) in changes.items()}
    con.execute("BEGIN IMMEDIATE")
    try:
        if not con.execute("SELECT 1 FROM service_config WHERE k=?", (batch,)).fetchone():
            con.execute("""
                UPDATE lessons SET data=json_remove(json_set(data,
                    '$.video',json_extract(source.value,'$[1]')), '$.guide')
                FROM json_each(?) AS source
                WHERE lessons.topic=CAST(source.key AS TEXT)
                  AND json_extract(data,'$.video')=json_extract(source.value,'$[0]')
            """, (json.dumps(rows),))
            con.execute("INSERT INTO service_config(k,v) VALUES(?,?)", (batch, "1"))
        con.commit()
    except Exception:
        con.rollback()
        raise
