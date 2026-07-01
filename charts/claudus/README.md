# Motus Helm Chart

This Helm chart deploys the Motus word game application to Kubernetes.

## Prerequisites

- Kubernetes cluster (1.19+)
- Helm 3.0+
- NGINX Ingress Controller
- cert-manager (optional, for TLS certificates)

## Installation

### 1. Build and Push Docker Image

```bash
# Build the Docker image
docker build -t your-registry/motus:1.0.0 .

# Push to your container registry
docker push your-registry/motus:1.0.0
```

### 2. Update values.yaml

Edit `helm/motus/values.yaml` and update:

```yaml
image:
  repository: your-registry/motus  # Your image repository
  tag: "1.0.0"

ingress:
  hosts:
    - host: motus.yourdomain.com  # Your domain
      paths:
        - path: /
          pathType: Prefix
  tls:
    - secretName: motus-tls
      hosts:
        - motus.yourdomain.com
```

### 3. Install the Chart

```bash
# Install with default values
helm install motus ./helm/motus

# Or install with custom values
helm install motus ./helm/motus -f custom-values.yaml

# Install in a specific namespace
helm install motus ./helm/motus -n motus-namespace --create-namespace
```

### 4. Upgrade the Chart

```bash
helm upgrade motus ./helm/motus

# Or with custom values
helm upgrade motus ./helm/motus -f custom-values.yaml
```

### 5. Uninstall the Chart

```bash
helm uninstall motus
```

## Configuration

The following table lists the configurable parameters:

| Parameter | Description | Default |
|-----------|-------------|---------|
| `replicaCount` | Number of replicas | `2` |
| `image.repository` | Image repository | `motus` |
| `image.tag` | Image tag | `1.0.0` |
| `image.pullPolicy` | Image pull policy | `IfNotPresent` |
| `service.type` | Service type | `ClusterIP` |
| `service.port` | Service port | `3000` |
| `ingress.enabled` | Enable ingress | `true` |
| `ingress.className` | Ingress class name | `nginx` |
| `ingress.hosts` | Ingress hosts | `[motus.example.com]` |
| `resources.limits.cpu` | CPU limit | `500m` |
| `resources.limits.memory` | Memory limit | `512Mi` |
| `autoscaling.enabled` | Enable autoscaling | `false` |
| `autoscaling.minReplicas` | Minimum replicas | `2` |
| `autoscaling.maxReplicas` | Maximum replicas | `10` |

## Features

### WebSocket Support

The ingress is configured with WebSocket support for real-time multiplayer functionality:

```yaml
annotations:
  nginx.ingress.kubernetes.io/websocket-services: "motus"
  nginx.ingress.kubernetes.io/proxy-read-timeout: "3600"
  nginx.ingress.kubernetes.io/proxy-send-timeout: "3600"
```

### High Availability

The chart includes pod anti-affinity rules to distribute pods across different nodes for better availability.

### Auto-scaling

Enable horizontal pod autoscaling by setting:

```yaml
autoscaling:
  enabled: true
  minReplicas: 2
  maxReplicas: 10
  targetCPUUtilizationPercentage: 80
```

### TLS/SSL

The chart supports automatic TLS certificate provisioning using cert-manager:

```yaml
ingress:
  annotations:
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
  tls:
    - secretName: motus-tls
      hosts:
        - motus.yourdomain.com
```

## Monitoring

Health checks are configured:

- **Liveness probe**: HTTP GET on `/` every 10s (after 30s initial delay)
- **Readiness probe**: HTTP GET on `/` every 5s (after 10s initial delay)

## Notes

**Important**: Since this is a WebSocket application with multiplayer sessions, be aware that:

1. Sessions are stored in-memory on each pod
2. For production use with multiple replicas, consider implementing:
   - Sticky sessions (session affinity) in the ingress
   - Or use a shared state store (Redis) for multiplayer sessions
   - Or use a service mesh for session routing

To enable sticky sessions, add to ingress annotations:

```yaml
ingress:
  annotations:
    nginx.ingress.kubernetes.io/affinity: "cookie"
    nginx.ingress.kubernetes.io/session-cookie-name: "motus-session"
```
