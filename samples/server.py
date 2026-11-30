import asyncio
from typing import Dict, List, Optional
from dataclasses import dataclass

@dataclass
class GridNode:
    node_id: str
    latency_ms: float
    active: bool = True

class NeuralNetController:
    """Manages decentralized telemetry relays across the neon grid."""

    def __init__(self, region: str = "sector-07") -> None:
        self.region = region
        self._nodes: Dict[str, GridNode] = {}

    async def register_node(self, node_id: str, latency: float) -> bool:
        if latency > 150.0:
            print(f"[WARN] Node {node_id} latency too high: {latency}ms")
            return False
        
        node = GridNode(node_id=node_id, latency_ms=latency)
        self._nodes[node_id] = node
        print(f"[INFO] Node registered: {node_id} in {self.region}")
        return True

    def get_optimal_node(self) -> Optional[GridNode]:
        active_nodes = [n for n in self._nodes.values() if n.active]
        if not active_nodes:
            return None
        return min(active_nodes, key=lambda n: n.latency_ms)

if __name__ == "__main__":
    controller = NeuralNetController()
    asyncio.run(controller.register_node("node-alpha-1", 12.4))
