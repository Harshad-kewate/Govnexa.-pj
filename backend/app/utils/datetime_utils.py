from datetime import datetime, timezone

def utc_now() -> datetime:
    """
    Returns current UTC datetime without timezone info (naive UTC)
    for seamless compatibility with SQLite and standard DateTime columns.
    Replaces deprecated datetime.utcnow() in Python 3.12+.
    """
    return datetime.now(timezone.utc).replace(tzinfo=None)

def utc_now_aware() -> datetime:
    """Returns timezone-aware current UTC datetime."""
    return datetime.now(timezone.utc)
