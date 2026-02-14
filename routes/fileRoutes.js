const express = require('express');
const router = express.Router();
const File = require('../models/File');
const upload = require('../config/multer');
const fs = require('fs');
const path = require('path');
const authMiddleware = require('../middleware/authMiddleware');

// Apply auth middleware to all routes
router.use(authMiddleware);

// @desc    Upload file(s)
// @route   POST /api/files/upload
// @access  Public
router.post('/upload', upload.array('files', 10), async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ success: false, message: 'No files uploaded' });
        }

        const fileRecords = await Promise.all(
            req.files.map(file =>
                File.create({
                    filename: file.filename,
                    originalName: file.originalname,
                    mimeType: file.mimetype,
                    size: file.size,
                    path: file.path
                })
            )
        );

        res.status(201).json({
            success: true,
            message: `${fileRecords.length} file(s) uploaded successfully`,
            data: fileRecords
        });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ success: false, message: 'Server error during upload' });
    }
});

// @desc    Get all files
// @route   GET /api/files
// @access  Public
router.get('/', async (req, res) => {
    try {
        const { search, sortBy = 'uploadedAt', order = 'desc' } = req.query;

        let query = {};
        if (search) {
            query.originalName = { $regex: search, $options: 'i' };
        }

        const files = await File.find(query).sort({ [sortBy]: order === 'desc' ? -1 : 1 });

        res.json({
            success: true,
            count: files.length,
            data: files
        });
    } catch (error) {
        console.error('Fetch files error:', error);
        res.status(500).json({ success: false, message: 'Server error fetching files' });
    }
});

// @desc    Download file
// @route   GET /api/files/download/:id
// @access  Public
router.get('/download/:id', async (req, res) => {
    try {
        const file = await File.findById(req.params.id);

        if (!file) {
            return res.status(404).json({ success: false, message: 'File not found' });
        }

        if (!fs.existsSync(file.path)) {
            return res.status(404).json({ success: false, message: 'File not found on disk' });
        }

        res.download(file.path, file.originalName);
    } catch (error) {
        console.error('Download error:', error);
        res.status(500).json({ success: false, message: 'Server error during download' });
    }
});

// @desc    View file (inline)
// @route   GET /api/files/view/:id
// @access  Private
router.get('/view/:id', async (req, res) => {
    try {
        const file = await File.findById(req.params.id);

        if (!file) {
            return res.status(404).json({ success: false, message: 'File not found' });
        }

        if (!fs.existsSync(file.path)) {
            return res.status(404).json({ success: false, message: 'File not found on disk' });
        }

        // Set content type and send file for inline viewing
        res.setHeader('Content-Type', file.mimeType);
        res.setHeader('Content-Disposition', `inline; filename="${file.originalName}"`);
        res.sendFile(path.resolve(file.path));
    } catch (error) {
        console.error('View error:', error);
        res.status(500).json({ success: false, message: 'Server error during viewing' });
    }
});

// @desc    Delete file
// @route   DELETE /api/files/:id
// @access  Public
router.delete('/:id', async (req, res) => {
    try {
        const file = await File.findById(req.params.id);

        if (!file) {
            return res.status(404).json({ success: false, message: 'File not found' });
        }

        // Delete from disk
        if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
        }

        // Delete from database
        await File.findByIdAndDelete(req.params.id);

        res.json({
            success: true,
            message: 'File deleted successfully'
        });
    } catch (error) {
        console.error('Delete error:', error);
        res.status(500).json({ success: false, message: 'Server error during deletion' });
    }
});

module.exports = router;
