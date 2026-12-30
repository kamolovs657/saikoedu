"""Install curated YouTube links once. Values are [video ID, start in seconds]."""
import json
from pathlib import Path

BATCH = "uz_lesson_videos_20261230"
EMBED = "https://www.youtube-nocookie.com/embed/"


def install(con, active_topics=None):
    if con.execute("SELECT 1 FROM service_config WHERE k=?", (UNIQUE_BATCH,)).fetchone():
        restore_active(con, active_topics)
        add_topics(con, active_topics)
        return
    fresh = not con.execute("SELECT 1 FROM service_config WHERE k=?", (BATCH,)).fetchone()
    if not fresh:
        install_legacy(con)
    install_unique(con, fresh, active_topics)
    add_topics(con, active_topics)


def install_legacy(con):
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

UNIQUE_BATCH = "unique_lesson_sources_v1"


def install_unique(con, fresh=False, active_topics=None):
    """Keep a reversible snapshot, respecting edits made after the catalog export."""
    if con.execute("SELECT 1 FROM service_config WHERE k=?", (UNIQUE_BATCH,)).fetchone():
        return
    plan = json.loads(Path(__file__).with_name("unique_sources.json").read_text(encoding="utf8"))
    con.execute("BEGIN IMMEDIATE")
    try:
        if con.execute("SELECT 1 FROM service_config WHERE k=?", (UNIQUE_BATCH,)).fetchone():
            con.rollback()
            return
        rows = con.execute("""
            SELECT topic,json_extract(data,'$.video'),json_extract(data,'$.guide')
            FROM lessons
        """).fetchall()
        reserved, pending = set(), {}
        for topic, url, guide in rows:
            if active_topics is not None and topic not in active_topics:
                continue
            if topic in plan and (url == EMBED + plan[topic][0] or (fresh and not url)):
                pending[topic] = [url, guide]
            elif url:
                reserved.add(url)
        edits = {}
        for topic, (url, guide) in pending.items():
            code = plan[topic][1]
            target = EMBED + code if code else ""
            if target in reserved:
                target = ""
            if target:
                reserved.add(target)
            if (url or "") != target:
                edits[topic] = target
        if edits:
            con.execute("""
                UPDATE lessons SET data=json_remove(json_set(data,'$.video',src.value),'$.guide')
                FROM json_each(?) AS src WHERE lessons.topic=CAST(src.key AS TEXT)
            """, (json.dumps(edits),))
        backup = {topic: pending[topic] for topic in edits}
        con.execute("INSERT INTO service_config(k,v) VALUES(?,?)", (UNIQUE_BATCH, json.dumps(backup)))
        con.commit()
    except Exception:
        con.rollback()
        raise


def restore_active(con, active_topics):
    # The first deployment counted retired rows as owners of three active videos.
    marker = 'restore_retired_collisions_v1'
    if active_topics is None or con.execute("SELECT 1 FROM service_config WHERE k=?", (marker,)).fetchone():
        return
    con.execute("BEGIN IMMEDIATE")
    try:
        backup = json.loads(con.execute("SELECT v FROM service_config WHERE k=?", (UNIQUE_BATCH,)).fetchone()[0])
        targets = {"WEB-BACKEND-032": "1ztYVUetfr0", "WEB-CSS-002": "0nz5wXX_ppw", "WEB-JS-003": "Z4E2xjTCyjM"}
        for topic, code in targets.items():
            if topic in active_topics and backup.get(topic, [None])[0] == EMBED + code:
                con.execute("""
                    UPDATE lessons SET data=json_set(data,'$.video',?)
                    WHERE topic=? AND json_extract(data,'$.video')=''
                    AND NOT EXISTS (SELECT 1 FROM lessons WHERE json_extract(data,'$.video')=?
                    AND topic IN (SELECT value FROM json_each(?)))
                """, (EMBED+code, topic, EMBED+code, json.dumps(list(active_topics))))
        con.execute("INSERT OR IGNORE INTO service_config(k,v) VALUES(?,?)", (marker, "1"))
        con.commit()
    except Exception:
        con.rollback()
        raise


def add_topics(con, active_topics):
    """One-time import, limited to empty slots and links not used in the live catalog."""
    key = 'youtube_topic_additions_01'
    if con.execute("SELECT 1 FROM service_config WHERE k=?", (key,)).fetchone():
        return
    plan = json.loads(Path(__file__).with_name('topic_additions.json').read_text(encoding='utf8'))
    con.execute("BEGIN IMMEDIATE")
    try:
        if con.execute("SELECT 1 FROM service_config WHERE k=?", (key,)).fetchone():
            con.rollback()
            return
        current = {t: url for t, url in con.execute("SELECT topic,json_extract(data,'$.video') FROM lessons").fetchall()
                   if active_topics is None or t in active_topics}
        taken = set(current.values())
        edits = {}
        for t, code in plan.items():
            if t in current and not current[t] and EMBED+code not in taken:
                edits[t] = EMBED+code
                taken.add(EMBED+code)
        con.execute("""
            UPDATE lessons SET data=json_remove(json_set(data,'$.video',src.value),'$.guide')
            FROM json_each(?) AS src WHERE lessons.topic=CAST(src.key AS TEXT)
              AND coalesce(json_extract(data,'$.video'),'')=''
        """, (json.dumps(edits),))
        con.execute("INSERT INTO service_config(k,v) VALUES(?,?)", (key, json.dumps(list(edits))))
        con.commit()
    except Exception:
        con.rollback()
        raise
