const crypto = require('crypto');
const pool = require('../config/db');

const CATEGORIES = [
  'Diseño de Cejas',
  'Laminación',
  'Microblading',
  'Henna',
  'Pestañas',
  'Mantenimiento'
];

const ensureBenchmarkTable = async (executor = pool) => {
  await executor.query(`
    CREATE TABLE IF NOT EXISTS Benchmark_Datos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      lote_id VARCHAR(64) NOT NULL,
      codigo VARCHAR(64) NOT NULL,
      nombre VARCHAR(150) NOT NULL,
      categoria VARCHAR(80) NOT NULL,
      valor DECIMAL(12, 2) NOT NULL,
      fecha DATE NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_benchmark_lote (lote_id)
    )
  `);
};

const elapsedMs = (startNs) => Number(process.hrtime.bigint() - startNs) / 1e6;
const round2 = (n) => Math.round(n * 100) / 100;

const getStats = async (req, res, next) => {
  try {
    await ensureBenchmarkTable(pool);
    const readStart = process.hrtime.bigint();
    const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM Benchmark_Datos');
    const [latestRows] = await pool.query(
      'SELECT lote_id, COUNT(*) AS cantidad, MAX(created_at) AS fecha_carga FROM Benchmark_Datos GROUP BY lote_id ORDER BY fecha_carga DESC LIMIT 1'
    );
    const readLatencyMs = round2(elapsedMs(readStart));

    res.json({
      success: true,
      data: {
        totalRows: Number(total || 0),
        readLatencyMs,
        latestBatch: latestRows[0] || null
      }
    });
  } catch (error) {
    next(error);
  }
};

const bulkInsert = async (req, res, next) => {
  let connection;
  try {
    const serverStart = process.hrtime.bigint();
    const requestedCount = Number(req.body?.count ?? 10000);
    const requestedBatchSize = Number(req.body?.batchSize ?? 1000);

    const count = Number.isFinite(requestedCount)
      ? Math.min(Math.max(Math.trunc(requestedCount), 1), 50000)
      : 10000;
    const batchSize = Number.isFinite(requestedBatchSize)
      ? Math.min(Math.max(Math.trunc(requestedBatchSize), 100), 5000)
      : 1000;

    await ensureBenchmarkTable(pool);

    const batchId = `LOTE-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const todayIso = new Date().toISOString().slice(0, 10);

    const genStart = process.hrtime.bigint();
    const rows = new Array(count);
    for (let i = 0; i < count; i++) {
      const idx = i + 1;
      rows[i] = [
        batchId,
        `REG-${String(idx).padStart(5, '0')}`,
        `Registro de prueba #${idx}`,
        CATEGORIES[i % CATEGORIES.length],
        Number((25000 + (i % 50) * 3500).toFixed(2)),
        todayIso
      ];
    }
    const generationMs = round2(elapsedMs(genStart));

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const batchMetrics = [];
    const dbStart = process.hrtime.bigint();

    for (let offset = 0; offset < rows.length; offset += batchSize) {
      const chunk = rows.slice(offset, offset + batchSize);
      const batchStart = process.hrtime.bigint();
      await connection.query(
        'INSERT INTO Benchmark_Datos (lote_id, codigo, nombre, categoria, valor, fecha) VALUES ?',
        [chunk]
      );
      batchMetrics.push({
        batchIndex: batchMetrics.length + 1,
        rows: chunk.length,
        latencyMs: round2(elapsedMs(batchStart))
      });
    }

    await connection.commit();
    const dbInsertLatencyMs = round2(elapsedMs(dbStart));

    const verifyStart = process.hrtime.bigint();
    const [[{ total }]] = await connection.query('SELECT COUNT(*) AS total FROM Benchmark_Datos');
    const verifyReadLatencyMs = round2(elapsedMs(verifyStart));

    const serverLatencyMs = round2(elapsedMs(serverStart));
    const latencies = batchMetrics.map((b) => b.latencyMs).sort((a, b) => a - b);
    const minBatchMs = latencies.length ? latencies[0] : 0;
    const maxBatchMs = latencies.length ? latencies[latencies.length - 1] : 0;
    const avgBatchMs = latencies.length
      ? round2(latencies.reduce((acc, v) => acc + v, 0) / latencies.length)
      : 0;
    const p95Index = latencies.length ? Math.min(latencies.length - 1, Math.floor(latencies.length * 0.95)) : 0;
    const p95BatchMs = latencies.length ? latencies[p95Index] : 0;
    const rowsPerSecond = dbInsertLatencyMs > 0
      ? Math.round((count / (dbInsertLatencyMs / 1000)))
      : count;

    res.status(201).json({
      success: true,
      message: `Se insertaron ${count.toLocaleString('es-CO')} registros en la base de datos.`,
      data: {
        batchId,
        insertedCount: count,
        batchSize,
        totalBatches: batchMetrics.length,
        totalRowsInTable: Number(total || 0),
        generationMs,
        dbInsertLatencyMs,
        verifyReadLatencyMs,
        serverLatencyMs,
        rowsPerSecond,
        batchStats: {
          minMs: minBatchMs,
          avgMs: avgBatchMs,
          p95Ms: p95BatchMs,
          maxMs: maxBatchMs
        },
        batches: batchMetrics
      }
    });
  } catch (error) {
    if (connection) {
      try { await connection.rollback(); } catch (_) {}
    }
    next(error);
  } finally {
    if (connection) connection.release();
  }
};

const cleanupBenchmark = async (req, res, next) => {
  try {
    await ensureBenchmarkTable(pool);
    const start = process.hrtime.bigint();
    await pool.query('TRUNCATE TABLE Benchmark_Datos');
    const cleanupLatencyMs = round2(elapsedMs(start));

    res.json({
      success: true,
      message: 'Tabla de pruebas limpiada correctamente.',
      data: {
        cleanupLatencyMs,
        totalRows: 0
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStats,
  bulkInsert,
  cleanupBenchmark
};
