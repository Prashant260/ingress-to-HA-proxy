# Three-Tier Kubernetes Learning App

This project is a small three-tier application for practicing Kubernetes deployments:

- Frontend: static Nginx site
- Backend: Node.js Express API
- Database: MySQL

The app is intentionally simple: the frontend calls the backend, and the backend stores todo items in MySQL.

## Project Layout

```text
.
|-- backend/
|   |-- Dockerfile
|   |-- package.json
|   `-- src/server.js
|-- frontend/
|   |-- Dockerfile
|   |-- nginx.conf
|   `-- src/
|       |-- index.html
|       |-- app.js
|       `-- styles.css
|-- k8s/
|   |-- 00-namespace.yaml
|   |-- 01-configmap.yaml
|   |-- 02-secret.yaml
|   |-- 03-mysql.yaml
|   |-- 04-api.yaml
|   |-- 05-frontend.yaml
|   `-- 06-ingress.yaml
|-- extras/
|   `-- haproxy-ingress.yaml
`-- docker-compose.yml
```

## Run Locally With Docker Compose

```powershell
docker compose up --build
```

Then open:

```text
http://localhost:8080
```

Backend API health check:

```text
http://localhost:3000/healthz
```

## Build Images For Kubernetes

For Docker Desktop Kubernetes:

```powershell
docker build -t three-tier-api:1.0 ./backend
docker build -t three-tier-frontend:1.0 ./frontend
```

For Minikube:

```powershell
minikube image build -t three-tier-api:1.0 ./backend
minikube image build -t three-tier-frontend:1.0 ./frontend
```

## Deploy To Kubernetes

```powershell
kubectl apply -f k8s/
```

Check rollout status:

```powershell
kubectl -n three-tier-demo get pods
kubectl -n three-tier-demo get svc
kubectl -n three-tier-demo get ingress
```

If you do not have an ingress controller yet, use port-forwarding:

```powershell
kubectl -n three-tier-demo port-forward svc/frontend 8080:80
```

Then open:

```text
http://localhost:8080
```

## Ingress Notes

The provided ingress routes:

- `/` to the frontend service
- `/api` to the backend service

It uses the host:

```text
three-tier.local
```

For local ingress testing, add this to your hosts file after finding your cluster ingress IP:

```text
127.0.0.1 three-tier.local
```

With Minikube, you can usually run:

```powershell
minikube addons enable ingress
minikube tunnel
```

Then visit:

```text
http://three-tier.local
```

If you are using the HAProxy Kubernetes ingress controller instead of Nginx, apply the optional ingress after the main manifests:

```powershell
kubectl apply -f extras/haproxy-ingress.yaml
```

If you use the HAProxy ingress file, you can delete the default Nginx ingress first:

```powershell
kubectl -n three-tier-demo delete ingress three-tier-ingress
```

## Useful Practice Tasks

1. Scale the API:

   ```powershell
   kubectl -n three-tier-demo scale deploy/api --replicas=3
   ```

2. Watch traffic spread across API pods:

   ```powershell
   kubectl -n three-tier-demo logs -f deploy/api
   ```

3. Delete an API pod and watch Kubernetes replace it:

   ```powershell
   kubectl -n three-tier-demo delete pod -l app=api
   ```

4. Update an image tag and perform a rollout:

   ```powershell
   kubectl -n three-tier-demo rollout status deploy/api
   kubectl -n three-tier-demo rollout history deploy/api
   ```

## Clean Up

```powershell
kubectl delete -f k8s/
docker compose down -v
```
