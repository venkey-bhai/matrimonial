import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.config.logging import configure_logging
from app.config.settings import get_settings
from app.routers.ai import router as ai_router
from app.routers.health import router as health_router


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings = get_settings()
    logger = logging.getLogger(__name__)
    logger.info(
        "Starting %s in %s environment",
        settings.service_name,
        settings.environment,
    )
    yield
    logger.info("Shutting down %s", settings.service_name)


def create_app() -> FastAPI:
    settings = get_settings()
    configure_logging(settings.log_level)

    application = FastAPI(
        title="MatrimonialApp AI Service",
        version="0.2.0",
        description=(
            "FastAPI service for biodata/Jathagam extraction and AI matchmaking recommendations."
        ),
        lifespan=lifespan,
    )
    application.include_router(health_router)
    application.include_router(ai_router)
    return application


app = create_app()
