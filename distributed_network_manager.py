# distributed_network_manager.py
"""
Python port of PHP DistributedNetworkManager.

Conversions:
  - PHP Redis extension        -> redis-py
  - curl                       -> httpx
  - array_key_first + arsort   -> sorted(dict, key=..., reverse=True)[0]
  - uniqid('sync_')            -> uuid.uuid4().hex[:12]
  - date('c')                  -> datetime.now(timezone.utc).isoformat()
  - microtime(true)            -> time.perf_counter()
"""

import json
import os
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import httpx
import redis


class DistributedNetworkManager:
    # Weighting constants (match PHP)
    W_DISTANCE = 0.4
    W_LOAD = 0.3
    W_TYPE = 0.2
    W_LATENCY = 0.1

    # Rough geo distance matrix in arbitrary units (0 = same region, 100 = far)
    REGION_DISTANCE = {
        ("us-east", "us-east"): 0,
        ("us-east", "us-west"): 60,
        ("us-east", "eu-central"): 80,
        ("us-west", "us-west"): 0,
        ("us-west", "eu-central"): 70,
        ("eu-central", "eu-central"): 0,
    }

    # Approximate network latency in ms (used for latency score)
    REGION_LATENCY_MS = {
        ("us-east", "us-east"): 5,
        ("us-east", "us-west"): 40,
        ("us-east", "eu-central"): 90,
        ("us-west", "us-west"): 5,
        ("us-west", "eu-central"): 80,
        ("eu-central", "eu-central"): 5,
    }

    def __init__(self, redis_url: Optional[str] = None,
                 prefix: str = "media_network:") -> None:
        self.servers: Dict[str, Dict[str, Any]] = {
            "us-east": {
                "api_endpoint": "https://api1.usa-east.yourdomain.com",
                "storage_path": "/mnt/media_storage/us-east/",
                "max_connections": 1000,
                "current_load": 0,
                "healthy": True,
            },
            "us-west": {
                "api_endpoint": "https://api2.usa-west.yourdomain.com",
                "storage_path": "/mnt/media_storage/us-west/",
                "max_connections": 800,
                "current_load": 0,
                "healthy": True,
            },
            "eu-central": {
                "api_endpoint": "https://api3.eu-central.yourdomain.com",
                "storage_path": "/mnt/media_storage/eu-central/",
                "max_connections": 1200,
                "current_load": 0,
                "healthy": True,
            },
        }
        redis_url = redis_url or os.environ.get("REDIS_URL", "redis://localhost:6379")
        self.redis = redis.from_url(redis_url, decode_responses=True)
        self.prefix = prefix

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------
    def route_request(self, request_type: str, client_ip: str,
                      data_size: int = 0) -> Dict[str, Any]:
        client_region = self._get_client_region(client_ip)
        selected = self._select_optimal_server(client_region, request_type, data_size)
        self._update_server_load(selected, data_size)
        self._log_routing(client_ip, selected, request_type)

        return {
            "server": selected,
            "endpoint": self.servers[selected]["api_endpoint"],
            "region": client_region,
            "load_balancing_score": self._calculate_load_score(selected),
        }

    def sync_across_network(self, media_id: str, action: str) -> List[Dict[str, Any]]:
        sync_tasks: List[Dict[str, Any]] = []
        for region, server in self.servers.items():
            task_id = "sync_" + uuid.uuid4().hex[:12]
            sync_tasks.append({
                "task_id": task_id,
                "region": region,
                "action": action,
                "media_id": media_id,
                "endpoint": server["api_endpoint"] + "/sync",
                "status": "pending",
            })
            self.redis.rpush(
                f"{self.prefix}sync_queue:{region}",
                json.dumps({
                    "media_id": media_id,
                    "action": action,
                    "timestamp": int(time.time()),
                }),
            )
        self._monitor_sync_completion(sync_tasks)
        return sync_tasks

    def health_check_network(self) -> Dict[str, Any]:
        report: Dict[str, Any] = {}
        for region, server in self.servers.items():
            t0 = time.perf_counter()
            try:
                with httpx.Client(timeout=5.0) as client:
                    resp = client.get(server["api_endpoint"] + "/health")
                http_code = resp.status_code
                response_time_ms = round((time.perf_counter() - t0) * 1000, 2)
                storage_accessible = os.access(server["storage_path"], os.R_OK)

                report[region] = {
                    "api_healthy": http_code == 200,
                    "response_time_ms": response_time_ms,
                    "storage_accessible": storage_accessible,
                    "current_load": server["current_load"],
                    "max_connections": server["max_connections"],
                    "load_percentage": round(
                        server["current_load"] / server["max_connections"] * 100, 2
                    ),
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                }
                self.servers[region]["healthy"] = (
                    http_code == 200 and storage_accessible
                )
            except Exception as e:  # noqa: BLE001
                report[region] = {
                    "api_healthy": False,
                    "error": str(e),
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                }
                self.servers[region]["healthy"] = False

        self.redis.set(f"{self.prefix}health_report", json.dumps(report), ex=60)
        return report

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------
    def _get_client_region(self, ip: str) -> str:
        # Simplistic: look up cached region or default to us-east
        cached = self.redis.get(f"{self.prefix}ip_region:{ip}")
        if cached:
            return cached
        # Placeholder: production would use a GeoIP DB
        return "us-east"

    def _select_optimal_server(self, client_region: str, request_type: str,
                               data_size: int) -> str:
        scores: Dict[str, float] = {}
        for region, server in self.servers.items():
            if not server["healthy"]:
                continue
            score = 0.0
            score += self._calculate_distance_score(client_region, region) * self.W_DISTANCE
            score += self._calculate_load_score(region) * self.W_LOAD
            score += self._calculate_type_score(region, request_type, data_size) * self.W_TYPE
            score += self._get_latency_score(client_region, region) * self.W_LATENCY
            scores[region] = score

        if not scores:
            raise RuntimeError("No healthy servers available")
        return sorted(scores.items(), key=lambda kv: kv[1], reverse=True)[0][0]

    def _calculate_distance_score(self, a: str, b: str) -> float:
        dist = self.REGION_DISTANCE.get((a, b), 100)
        return max(0.0, 1.0 - dist / 100.0)

    def _calculate_load_score(self, region: str) -> float:
        s = self.servers[region]
        load_pct = s["current_load"] / max(s["max_connections"], 1)
        return max(0.0, 1.0 - load_pct)

    def _calculate_type_score(self, region: str, request_type: str,
                              data_size: int) -> float:
        # Example heuristic: large uploads go to regions with more headroom
        if request_type == "upload" and data_size > 10_000_000:
            s = self.servers[region]
            headroom = 1 - s["current_load"] / max(s["max_connections"], 1)
            return headroom
        return 0.8  # neutral

    def _get_latency_score(self, a: str, b: str) -> float:
        latency = self.REGION_LATENCY_MS.get((a, b), 150)
        return max(0.0, 1.0 - latency / 200.0)

    def _update_server_load(self, region: str, data_size: int) -> None:
        # Approximate: each 1MB adds ~1 connection unit
        increment = max(1, data_size // (1024 * 1024))
        self.servers[region]["current_load"] += increment
        self.redis.set(
            f"{self.prefix}load:{region}",
            self.servers[region]["current_load"],
            ex=60,
        )

    def _log_routing(self, client_ip: str, server: str, request_type: str) -> None:
        self.redis.rpush(
            f"{self.prefix}routing_log",
            json.dumps({
                "client_ip": client_ip,
                "server": server,
                "request_type": request_type,
                "timestamp": int(time.time()),
            }),
        )

    def _monitor_sync_completion(self, sync_tasks: List[Dict[str, Any]]) -> None:
        # Placeholder — production would poll task statuses or subscribe
        for task in sync_tasks:
            task["status"] = "queued"
