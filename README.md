# Linux Web Deployment Lab

Deploying a small Node.js web app on Ubuntu (WSL2) the way it would be done on a Linux server: **Nginx** as a reverse proxy, **PM2** and **systemd** to keep the app running, and **Cloudflare Tunnel** to publish it without opening any inbound ports.

I built this personal project to practice the basic building blocks of Linux server deployment that cloud VMs (EC2, Compute Engine, Azure VMs) also rely on. It runs locally on WSL2, not on a cloud provider.

## Architecture

```mermaid
flowchart LR
    U[User] --> CF[Cloudflare edge]
    CF --> T
    subgraph WSL2["Ubuntu on WSL2"]
        T[cloudflared] --> N[Nginx :80]
        N --> A[Node.js app<br/>127.0.0.1:3000]
        P[PM2 / systemd] -. supervises .-> A
    end
```

## Tech Stack

| Area | Tools |
|------|-------|
| OS | Ubuntu on WSL2 (systemd enabled) |
| App | Node.js, Express |
| Reverse proxy | Nginx |
| Process management | PM2, systemd |
| Public access | Cloudflare Tunnel (Quick Tunnel) |
| Version control | Git, GitHub |

## What This Demonstrates

- Installing and configuring services on Linux (`apt`, `systemctl`)
- Running a Node.js app as a managed background process with auto-restart (PM2)
- Starting services automatically after a restart (`pm2 startup`, `systemctl enable`)
- Configuring Nginx as a reverse proxy in front of an app that only listens on localhost
- Publishing a local service through an outbound tunnel instead of opening inbound ports

## Project Structure

```
web-deploy-lab/
├── app.js               # Express app
├── package.json
├── deploy/
│   └── nginx.conf       # Nginx reverse proxy config
└── .gitignore
```

## Prerequisites
- Windows 10/11 with WSL2 and an Ubuntu distribution
- systemd enabled in WSL (see `/etc/wsl.conf`: `[boot]` then `systemd=true`)
- A GitHub account (to clone the repo)

## How to Run

All commands run inside Ubuntu (WSL).

```bash
# 1. Install packages
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx git curl lsb-release tmux
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt install -y nodejs

# 2. Get the code
cd ~
git clone https://github.com/somnomnuy/web-deploy-lab.git
cd web-deploy-lab
npm install

# 3. Run with PM2 and start on boot
sudo npm install -g pm2
pm2 start app.js --name webapp
pm2 startup systemd      # run the command it prints
pm2 save

# 4. Configure Nginx
sudo cp deploy/nginx.conf /etc/nginx/sites-available/webapp
sudo ln -sf /etc/nginx/sites-available/webapp /etc/nginx/sites-enabled/webapp
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl reload nginx

# 5. Check
curl -i http://localhost/
```

Open http://localhost in a Windows browser to see the page.

### Public access with Cloudflare Quick Tunnel (optional)

```bash
# install cloudflared
sudo mkdir -p --mode=0755 /usr/share/keyrings
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | sudo tee /usr/share/keyrings/cloudflare-main.gpg >/dev/null
echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared $(lsb_release -cs) main" | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt update && sudo apt install -y cloudflared

# start a temporary tunnel
tmux new -s tunnel
cloudflared tunnel --url http://localhost:80
```

cloudflared prints a random `https://*.trycloudflare.com` URL. Quick Tunnels are meant for testing, the URL changes each time, and the site is public while the tunnel runs, so stop it with Ctrl+C when done.

## Verification

| Test | Command | Expected result |
|------|---------|-----------------|
| App runs under PM2 | `pm2 list` | `webapp` is online |
| Nginx config is valid | `sudo nginx -t` | syntax is ok |
| Reverse proxy works | `curl -i http://localhost/` | HTTP 200 on port 80 |
| App only listens on localhost | `sudo ss -tlnp` | app on 127.0.0.1:3000 |
| Auto-restart on crash | `kill <PID>` of the app, then `pm2 list` | PM2 restarts it, restart count increases |
| Services return after WSL restart | `wsl --shutdown` (PowerShell), reopen Ubuntu, `pm2 list` | `webapp` and Nginx are running again |


## Security Notes
- The app binds to `127.0.0.1`, so it is reachable only through Nginx
- Cloudflare Tunnel makes an outbound connection, so no inbound port forwarding is needed
- Quick Tunnel URLs are public to anyone with the link, so the tunnel is stopped after testing


## Limitations

- Runs on WSL2 on a local machine, not on a cloud VM, so it is not available 24/7. WSL may stop when no terminal or process keeps it running.
- Quick Tunnel is for testing only (random URL, no uptime guarantee)
- Single instance, no HTTPS configuration on Nginx itself (TLS is handled by Cloudflare at the edge), no monitoring



## What I Learned
- How Nginx, the app and the process manager fit together in front of a Node.js service
- Why services should bind to localhost behind a reverse proxy
- What systemd does and how PM2 integrates with it
- How an outbound tunnel differs from port forwarding
