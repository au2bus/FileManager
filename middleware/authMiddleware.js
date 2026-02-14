const authMiddleware = (req, res, next) => {
    const password = req.headers['x-auth-password'] || req.query.password;

    if (!process.env.SITE_PASSWORD) {
        console.warn('Warning: SITE_PASSWORD not set in env');
        return next();
    }

    if (password === process.env.SITE_PASSWORD) {
        next();
    } else {
        res.status(401).json({
            success: false,
            message: 'Unauthorized: Invalid password'
        });
    }
};

module.exports = authMiddleware;
