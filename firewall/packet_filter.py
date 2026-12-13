from dataclasses import dataclass

@dataclass(frozen=True)
class Packet:
    src_ip: str
    dst_ip: str
    dst_port: int
    protocol: str  # "TCP" or "UDP"

RULES = [
    # (action, src_ip_or_any, dst_port_or_any, protocol_or_any)
    ("ALLOW", "10.0.0.5", 22, "TCP"),      # SSH from admin host
    ("ALLOW", "ANY", 443, "TCP"),        # HTTPS outbound/inbound
    ("BLOCK", "192.168.1.50", "ANY", "ANY"),
]

def evaluate_packet(pkt: Packet, rules=RULES) -> str:
    for action, src, port, proto in rules:
        src_match = (src == "ANY" or src == pkt.src_ip)
        port_match = (port == "ANY" or port == pkt.dst_port)
        proto_match = (proto == "ANY" or proto == pkt.protocol)
        if src_match and port_match and proto_match:
            return action
    return "DENY"  # Default-deny fallback

# Example check
test_pkt = Packet(src_ip="10.0.0.5", dst_ip="10.0.0.10", dst_port=22, protocol="TCP")
print(evaluate_packet(test_pkt))  # ALLOW
