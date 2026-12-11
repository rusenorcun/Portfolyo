"""Vercel FastAPI giriş noktası (msg.rorcun.com gelen kutusu)."""
from app.inbox import create_app

app = create_app()
