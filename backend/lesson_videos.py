"""Install curated YouTube links once. Values are [video ID, start in seconds]."""
import json
from pathlib import Path

BATCH = "uz_lesson_videos_20261230"
EMBED = "https://www.youtube-nocookie.com/embed/"


def install(con):
    # A removed or replaced video must stay that way across cold starts.
    if con.execute("SELECT 1 FROM service_config WHERE k=?", (BATCH,)).fetchone():
        return
    sources = Path(__file__).with_name("uz_videos.json").read_text(encoding="utf8")
    con.execute("BEGIN IMMEDIATE")
    try:
        if not con.execute("SELECT 1 FROM service_config WHERE k=?", (BATCH,)).fetchone():
            con.execute("""
                UPDATE lessons SET data=json_set(data,
                    '$.video', ? || json_extract(source.value,'$[0]'),
                    '$.guide', json(source.value))
                FROM json_each(?) AS source
                WHERE lessons.topic=CAST(source.key AS TEXT) AND coalesce(json_extract(data,'$.video'),'')=''
            """, (EMBED, sources))
            con.execute("INSERT INTO service_config(k,v) VALUES(?,?)", (BATCH, "1"))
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
