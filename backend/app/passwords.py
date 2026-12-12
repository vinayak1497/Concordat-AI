"""Pwned Passwords range queries. Never send or persist the full digest."""

import hashlib
import re

import httpx
from fastapi import HTTPException


def screen(password: str):
    encoded = password.encode("utf-8")
    if len(password) < 15 or len(encoded) > 72:
        raise HTTPException(
            422,
            "Choose a passphrase of at least 15 characters and at most 72 UTF-8 bytes.",
        )
    # SHA-1 is required by the range protocol. Supabase alone owns password storage.
    digest = hashlib.sha1(encoded, usedforsecurity=False).hexdigest().upper()
    try:
        result = httpx.get(
            "https://api.pwnedpasswords.com/range/" + digest[:5],
            headers={"Add-Padding": "true", "User-Agent": "Concordat-Workforce"},
            timeout=6,
        )
        result.raise_for_status()
        rows = result.text.splitlines()
        if not rows or any(
            not re.fullmatch(r"[A-Fa-f0-9]{35}:[0-9]+", row) for row in rows
        ):
            raise ValueError()
        if any(row[:35].upper() == digest[5:] and int(row[36:]) > 0 for row in rows):
            raise HTTPException(
                422,
                "This password appears in breach data. Choose a different passphrase using password recovery.",
            )
    except (httpx.HTTPError, ValueError):
        raise HTTPException(
            503, "Password screening is temporarily unavailable. Please retry."
        ) from None
