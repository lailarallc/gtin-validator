"""Shared rate limiter instance for the application."""

from __future__ import annotations

from ipaddress import ip_address, ip_network

from slowapi import Limiter
from slowapi.util import get_remote_address
from starlette.requests import Request

# Cloudflare's published ranges, https://www.cloudflare.com/ips/ (2026-12-20).
CLOUDFLARE_NETWORKS = tuple(
    ip_network(cidr)
    for cidr in (
        "173.245.48.0/20",
        "103.21.244.0/22",
        "103.22.200.0/22",
        "103.31.4.0/22",
        "141.101.64.0/18",
        "108.162.192.0/18",
        "190.93.240.0/20",
        "188.114.96.0/20",
        "197.234.240.0/22",
        "198.41.128.0/17",
        "162.158.0.0/15",
        "104.16.0.0/13",
        "104.24.0.0/14",
        "172.64.0.0/13",
        "131.0.72.0/22",
        "2400:cb00::/32",
        "2606:4700::/32",
        "2803:f800::/32",
        "2405:b500::/32",
        "2405:8100::/32",
        "2a06:98c0::/29",
        "2c0f:f248::/32",
    )
)


def _is_cloudflare(address: str) -> bool:
    try:
        ip = ip_address(address)
    except ValueError:
        return False
    return any(ip in network for network in CLOUDFLARE_NETWORKS)


def client_address(request: Request) -> str:
    """The visitor's own address, so visitors don't share one limit.

    On Fly the socket address is Fly's proxy, the same for everyone. Fly sets
    Fly-Client-IP to whoever connected to it and overwrites any copy a visitor
    sends. gtin.lailarallc.com goes through Cloudflare, so there that address is
    Cloudflare's, and only then is CF-Connecting-IP, the visitor Cloudflare saw,
    believed. Anyone calling the fly.dev address directly could forge it.
    """
    fly_client = request.headers.get("fly-client-ip", "").strip()
    if not fly_client:
        return get_remote_address(request)
    if _is_cloudflare(fly_client):
        return request.headers.get("cf-connecting-ip", "").strip() or fly_client
    return fly_client


limiter = Limiter(key_func=client_address)
