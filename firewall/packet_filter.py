
from dataclasses import dataclass
from ipaddress import ip_address
from typing import Literal

Action = Literal["ALLOW", "BLOCK"]
Protocol = Literal["TCP", "UDP"]


@dataclass(frozen=True)
class Packet:
    src_ip: str
    dst_ip: str
    dst_port: int
    protocol: Protocol

    def __post_init__(self):
        ip_address(self.src_ip)
        ip_address(self.dst_ip)

        if not 1 <= self.dst_port <= 65535:
            raise ValueError("Invalid destination port")

        if self.protocol not in ("TCP", "UDP"):
            raise ValueError("Unsupported protocol")


@dataclass(frozen=True)
class FirewallRule:
    action: Action
    src_ip: str = "ANY"
    dst_ip: str = "ANY"
    dst_port: int | str = "ANY"
    protocol: str = "ANY"

    def matches(self, packet: Packet) -> bool:
        return (
            (self.src_ip == "ANY" or self.src_ip == packet.src_ip)
            and
            (self.dst_ip == "ANY" or self.dst_ip == packet.dst_ip)
            and
            (self.dst_port == "ANY" or self.dst_port == packet.dst_port)
            and
            (self.protocol == "ANY" or self.protocol == packet.protocol)
        )


RULES = (
    FirewallRule("ALLOW", "10.0.0.5", dst_port=22, protocol="TCP"),
    FirewallRule("ALLOW", dst_port=443, protocol="TCP"),
    FirewallRule("BLOCK", "192.168.1.50"),
)


def evaluate_packet(
    packet: Packet,
    rules: tuple[FirewallRule, ...] = RULES
) -> str:
    for rule in rules:
        if rule.matches(packet):
            return rule.action

    return "DENY"


if __name__ == "__main__":
    test_packet = Packet(
        src_ip="10.0.0.5",
        dst_ip="10.0.0.10",
        dst_port=22,
        protocol="TCP"
    )

    print("Firewall decision:", evaluate_packet(test_packet))
