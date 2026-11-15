'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const multer = require('multer');

const UPLOADS_DIR = path.join(__dirname, '..', '..', 'uploads');
const UPLOADS_URL_PREFIX = '/uploads/';
const MAX_BYTES = 3 * 1024 * 1024; // 3 MB

// Garantiza que la carpeta pública de archivos exista.
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const TIPOS_PERMITIDOS = new Map([
    ['image/jpeg', ['.jpg', '.jpeg']],
    ['image/png', ['.png']],
    ['image/webp', ['.webp']],
]);

const MENSAJE_TIPO = 'Formato de imagen no permitido. Use archivos JPG, PNG o WEBP.';
const MENSAJE_TAMANO = 'La imagen supera el tamaño máximo permitido de 3 MB.';
const MENSAJE_CONTENIDO = 'El archivo no es una imagen válida (JPG, PNG o WEBP).';

function errorHttp(message, status = 400) {
    const error = new Error(message);
    error.status = status;
    return error;
}

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
    },
});

function fileFilter(_req, file, cb) {
    const extensiones = TIPOS_PERMITIDOS.get(file.mimetype);
    const ext = path.extname(file.originalname).toLowerCase();

    if (!extensiones || !extensiones.includes(ext)) {
        return cb(errorHttp(MENSAJE_TIPO));
    }
    return cb(null, true);
}

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_BYTES, files: 1 },
});

/**
 * Verifica la firma binaria (magic bytes) del archivo guardado para evitar
 * que un cliente suplante el tipo MIME de un archivo no-imagen.
 */
function tieneFirmaDeImagen(rutaArchivo) {
    const fd = fs.openSync(rutaArchivo, 'r');
    try {
        const buffer = Buffer.alloc(12);
        fs.readSync(fd, buffer, 0, 12, 0);

        const esJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
        const esPng = buffer.subarray(0, 8).equals(
            Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
        );
        const esWebp =
            buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
            buffer.subarray(8, 12).toString('ascii') === 'WEBP';

        return esJpeg || esPng || esWebp;
    } finally {
        fs.closeSync(fd);
    }
}

/**
 * Elimina del disco un archivo referenciado por una imagen_url local
 * ("/uploads/<nombre>"). Ignora URLs externas y errores de borrado.
 *
 * @param {string|null|undefined} imagenUrl
 */
function eliminarArchivoPorUrl(imagenUrl) {
    if (typeof imagenUrl !== 'string' || !imagenUrl.startsWith(UPLOADS_URL_PREFIX)) {
        return;
    }

    const nombre = path.basename(imagenUrl);
    if (!nombre) return;

    fs.unlink(path.join(UPLOADS_DIR, nombre), () => {});
}

/**
 * Construye la URL relativa pública del archivo subido en la petición.
 *
 * @param {import('express').Request} req
 * @returns {string|null}
 */
function obtenerImagenUrl(req) {
    return req.file ? `${UPLOADS_URL_PREFIX}${req.file.filename}` : null;
}

/**
 * Middleware reutilizable: `uploadImagen.single('imagen')`.
 * Responde 400 con mensajes legibles ante formato, tamaño o contenido inválido.
 */
function single(campo = 'imagen') {
    const manejador = upload.single(campo);

    return (req, res, next) => {
        manejador(req, res, (err) => {
            if (err) {
                if (err instanceof multer.MulterError) {
                    const message =
                        err.code === 'LIMIT_FILE_SIZE'
                            ? MENSAJE_TAMANO
                            : `No fue posible procesar la imagen enviada (${campo}).`;
                    return res.status(400).json({ message });
                }
                if (err.status === 400) {
                    return res.status(400).json({ message: err.message });
                }
                return next(err);
            }

            if (req.file && !tieneFirmaDeImagen(req.file.path)) {
                fs.unlink(req.file.path, () => {});
                return res.status(400).json({ message: MENSAJE_CONTENIDO });
            }

            return next();
        });
    };
}

module.exports = {
    single,
    obtenerImagenUrl,
    eliminarArchivoPorUrl,
    UPLOADS_DIR,
    MAX_BYTES,
};
