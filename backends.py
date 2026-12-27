# backends.py
from sqlalchemy import create_engine, Column, Integer, Float, String, Text
from sqlalchemy.orm import declarative_base, sessionmaker
from delta_scaled_storage import StorageBackend

Base = declarative_base()


class InternalStorageRow(Base):
    __tablename__ = "internal_storage"
    id = Column(Integer, primary_key=True)
    delta_value = Column(Integer)
    block_count = Column(Integer)
    total_size = Column(Integer)
    processing_time = Column(Float)
    blocks_json = Column(Text)


class ExternalStorageRow(Base):
    __tablename__ = "external_storage"
    id = Column(Integer, primary_key=True)
    delta_value = Column(Integer)
    file_path = Column(String(512))
    original_size = Column(Integer)
    compressed_size = Column(Integer)
    compression_ratio = Column(Float)


class SQLAlchemyBackend(StorageBackend):
    def __init__(self, url: str) -> None:
        self.engine = create_engine(url)
        Base.metadata.create_all(self.engine)
        self.Session = sessionmaker(bind=self.engine)

    def insert_internal(self, delta, block_count, total_size,
                        processing_time, blocks_json) -> int:
        with self.Session() as s:
            row = InternalStorageRow(
                delta_value=delta, block_count=block_count,
                total_size=total_size, processing_time=processing_time,
                blocks_json=blocks_json,
            )
            s.add(row)
            s.commit()
            return row.id

    def insert_external(self, delta, file_path, original_size,
                        compressed_size, compression_ratio) -> int:
        with self.Session() as s:
            row = ExternalStorageRow(
                delta_value=delta, file_path=file_path,
                original_size=original_size, compressed_size=compressed_size,
                compression_ratio=compression_ratio,
            )
            s.add(row)
            s.commit()
            return row.id
