import React, { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api';

const formatMs = (value) => `${Number(value || 0).toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ms`;

export default function DatabaseBenchmarkPanel() {
  const [count, setCount] = useState(10000);
  const [batchSize, setBatchSize] = useState(1000);
  const [stats, setStats] = useState(null);
  const [result, setResult] = useState(null);
  const [loadingInsert, setLoadingInsert] = useState(false);
  const [loadingStats, setLoadingStats] = useState(false);
  const [loadingClean, setLoadingClean] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadStats = useCallback(async (showLatencyMsg = false) => {
    setLoadingStats(true);
    setError('');
    const t0 = performance.now();
    try {
      const response = await api.get('/admin/benchmark/stats');
      const clientLatencyMs = Math.round((performance.now() - t0) * 100) / 100;
      const data = response.data?.data || {};
      setStats({ ...data, clientLatencyMs });
      if (showLatencyMsg) {
        setMessage(`Consulta completada. Latencia cliente: ${formatMs(clientLatencyMs)} | Latencia BD: ${formatMs(data.readLatencyMs)}`);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo consultar el estado de la base de datos.'));
    } finally {
      setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    loadStats(false);
  }, [loadStats]);

  const handleBulkInsert = async (event) => {
    event.preventDefault();
    setLoadingInsert(true);
    setError('');
    setMessage('');
    const t0 = performance.now();
    try {
      const response = await api.post(
        '/admin/benchmark/bulk-insert',
        { count: Number(count), batchSize: Number(batchSize) },
        { timeout: 120000 }
      );
      const totalClientLatencyMs = Math.round((performance.now() - t0) * 100) / 100;
      const data = response.data?.data || {};
      setResult({ ...data, totalClientLatencyMs });
      setStats((prev) => ({
        ...prev,
        totalRows: data.totalRowsInTable,
        readLatencyMs: data.verifyReadLatencyMs
      }));
      setMessage(
        `Carga completada: ${Number(data.insertedCount || 0).toLocaleString('es-CO')} registros subidos en ${formatMs(totalClientLatencyMs)} (BD: ${formatMs(data.dbInsertLatencyMs)}).`
      );
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo completar la carga masiva.'));
    } finally {
      setLoadingInsert(false);
    }
  };

  const handleCleanup = async () => {
    if (!window.confirm('¿Deseas vaciar todos los registros de la tabla de pruebas (Benchmark_Datos)?')) return;
    setLoadingClean(true);
    setError('');
    setMessage('');
    const t0 = performance.now();
    try {
      const response = await api.delete('/admin/benchmark/cleanup');
      const clientLatencyMs = Math.round((performance.now() - t0) * 100) / 100;
      const data = response.data?.data || {};
      setResult(null);
      setStats({ totalRows: 0, readLatencyMs: data.cleanupLatencyMs, clientLatencyMs });
      setMessage(`Tabla de pruebas limpiada en ${formatMs(clientLatencyMs)} (BD: ${formatMs(data.cleanupLatencyMs)}).`);
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo limpiar la tabla de pruebas.'));
    } finally {
      setLoadingClean(false);
    }
  };

  const isBusy = loadingInsert || loadingStats || loadingClean;

  return (
    <div className="panel admin-benchmark">
      <div className="section-heading">
        <p className="eyebrow">RENDIMIENTO Y BASE DE DATOS</p>
        <h2>Carga masiva y medición de latencia (10.000 datos)</h2>
        <p className="muted">
          Sube 10.000 registros reales a MySQL en lotes transaccionales y mide la latencia de red, servidor y base de datos.
        </p>
      </div>

      {message && <p className="alert success">{message}</p>}
      {error && <p className="alert error">{error}</p>}

      <form className="benchmark-controls" onSubmit={handleBulkInsert}>
        <label>
          Cantidad de datos
          <input
            type="number"
            min={1}
            max={50000}
            value={count}
            onChange={(e) => setCount(e.target.value)}
            disabled={isBusy}
            required
          />
        </label>
        <label>
          Tamaño de lote
          <input
            type="number"
            min={100}
            max={5000}
            step={100}
            value={batchSize}
            onChange={(e) => setBatchSize(e.target.value)}
            disabled={isBusy}
            required
          />
        </label>
        <div className="benchmark-actions">
          <button type="submit" className="btn-primary" disabled={isBusy}>
            {loadingInsert
              ? `Subiendo ${Number(count).toLocaleString('es-CO')} datos…`
              : `Subir ${Number(count).toLocaleString('es-CO')} datos`}
          </button>
          <button
            type="button"
            className="btn-outline"
            disabled={isBusy}
            onClick={() => loadStats(true)}
          >
            {loadingStats ? 'Midiendo…' : 'Medir latencia de lectura'}
          </button>
          <button
            type="button"
            className="btn-small reject"
            disabled={isBusy || !stats?.totalRows}
            onClick={handleCleanup}
          >
            {loadingClean ? 'Limpiando…' : 'Limpiar datos'}
          </button>
        </div>
      </form>

      {stats && (
        <div className="benchmark-summary-strip">
          <span>
            Registros actuales en tabla <code>Benchmark_Datos</code>:{' '}
            <strong>{Number(stats.totalRows || 0).toLocaleString('es-CO')}</strong>
          </span>
          <span>
            Última latencia de lectura BD: <strong>{formatMs(stats.readLatencyMs)}</strong>
            {stats.clientLatencyMs ? ` (E2E: ${formatMs(stats.clientLatencyMs)})` : ''}
          </span>
        </div>
      )}

      {result && (
        <div className="benchmark-results">
          <div className="benchmark-metrics-grid">
            <div className="metric-card highlight">
              <span className="metric-label">Latencia total (E2E)</span>
              <strong className="metric-value">{formatMs(result.totalClientLatencyMs)}</strong>
              <small>{(result.totalClientLatencyMs / 1000).toFixed(2)} s desde el navegador</small>
            </div>
            <div className="metric-card">
              <span className="metric-label">Latencia INSERT en BD</span>
              <strong className="metric-value">{formatMs(result.dbInsertLatencyMs)}</strong>
              <small>{result.totalBatches} lotes de {result.batchSize} filas</small>
            </div>
            <div className="metric-card">
              <span className="metric-label">Latencia verificación (SELECT)</span>
              <strong className="metric-value">{formatMs(result.verifyReadLatencyMs)}</strong>
              <small>Total en tabla: {Number(result.totalRowsInTable).toLocaleString('es-CO')}</small>
            </div>
            <div className="metric-card">
              <span className="metric-label">Rendimiento</span>
              <strong className="metric-value">{Number(result.rowsPerSecond).toLocaleString('es-CO')} filas/s</strong>
              <small>Lote mín {formatMs(result.batchStats?.minMs)} · máx {formatMs(result.batchStats?.maxMs)}</small>
            </div>
          </div>

          {Array.isArray(result.batches) && result.batches.length > 0 && (
            <div className="table-wrap benchmark-batches-table">
              <table>
                <thead>
                  <tr>
                    <th>Lote</th>
                    <th>Registros</th>
                    <th>Latencia BD</th>
                  </tr>
                </thead>
                <tbody>
                  {result.batches.map((batch) => (
                    <tr key={batch.batchIndex}>
                      <td>Lote #{batch.batchIndex}</td>
                      <td>{Number(batch.rows).toLocaleString('es-CO')}</td>
                      <td>{formatMs(batch.latencyMs)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
