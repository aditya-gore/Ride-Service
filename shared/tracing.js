/**
 * OpenTelemetry tracing bootstrap. Must be required and initTracing(serviceName) called
 * before any other imports (especially express) in each service.
 * Sends spans to Jaeger via OTLP HTTP (default http://localhost:4318).
 */
const { NodeSDK } = require('@opentelemetry/sdk-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { Resource } = require('@opentelemetry/resources');

let sdk = null;

function initTracing(serviceName) {
  if (sdk) return;
  const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4318';
  const traceExporter = new OTLPTraceExporter({ url: `${endpoint}/v1/traces` });
  const resource = new Resource({ 'service.name': serviceName });
  sdk = new NodeSDK({
    resource,
    traceExporter,
    instrumentations: [getNodeAutoInstrumentations()],
  });
  sdk.start();
}

module.exports = { initTracing };
