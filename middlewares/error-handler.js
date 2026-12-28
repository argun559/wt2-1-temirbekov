function mapPgError(err) {
    switch (err.code) {
        case '23505':
            return { status: 409, message: 'Resource already exists' };
        case '23503':
            return err.table === 'loans'
                ? { status: 400, message: 'Referenced record does not exist' }
                : { status: 409, message: 'Cannot delete record with existing references' };
        case '23514':
            return { status: 400, message: 'Invalid field value according to constraints' };
        case '22P02':
            return { status: 400, message: 'Invalid identifier or input syntax' };
        default:
            return null;
    }
}

function errorHandler(err, req, res, next) {
    console.error(err);

    const mapped = mapPgError(err);
    if (mapped) {
        return res.status(mapped.status).json({ error: mapped.message });
    }

    const status = err.status || err.statusCode || 500;
    const message = status >= 500 ? 'Internal server error' : err.message;
    return res.status(status).json({ error: message });
}

module.exports = errorHandler;