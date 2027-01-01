"""Package the Fieldbook order API without local credentials or build artifacts."""
from io import BytesIO
from pathlib import Path
from zipfile import ZIP_STORED, ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parents[1]
FILES = (
    '.dockerignore', '.gcloudignore', '.gitignore', 'Dockerfile', 'README.md',
    'api.py', 'compose.yaml', 'requirements.txt', 'schema.sql', 'test_api.py',
)
INPUTS = tuple(f'ai/data-starter/{name}' for name in FILES)


def build():
    buffer = BytesIO()
    with ZipFile(buffer, 'w') as archive:
        for name in (*INPUTS, 'LICENSE'):
            source = ROOT / name
            if not source.is_file() or source.resolve() != source:
                raise ValueError(f'Expected a regular file: {name}')
            entry = ZipInfo(f'order-service/{source.name}', (1980, 1, 1, 0, 0, 0))
            entry.create_system = 3  # Unix, regardless of the build host
            entry.external_attr = 0o100644 << 16
            entry.compress_type = ZIP_STORED
            archive.writestr(entry, source.read_bytes())
    (ROOT / 'ai/order-service.zip').write_bytes(buffer.getvalue())
    print('Built the order service starter with its license.')


if __name__ == '__main__':
    build()
