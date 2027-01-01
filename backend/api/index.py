from app.main import app, init_db

# Ensure tables are initialized even in serverless adapters that skip ASGI lifespan
init_db()
