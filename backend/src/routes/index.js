const express = require('express');
const authRoutes = require('./authRoutes');
const vehiculoRoutes = require('./vehiculoRoutes');
const colorRoutes = require('./colorRoutes');
const configuracionRoutes = require('./configuracionRoutes');
const adminRoutes = require('./adminRoutes');
const { sendSuccess } = require('../config/apiResponse');

const router = express.Router();

router.get('/health', (req, res) =>
  sendSuccess(res, {
    message: 'API MotoStudio operativa.',
    data: { status: 'ok', timestamp: new Date().toISOString() }
  })
);

router.use('/auth', authRoutes);
router.use('/vehiculos', vehiculoRoutes);
router.use('/colores', colorRoutes);
router.use('/configuraciones', configuracionRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
