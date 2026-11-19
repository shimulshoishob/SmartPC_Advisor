"""Plain-language, template-based explanations. Deterministic; cites only recorded specs."""

LABEL = {"gaming": "gaming", "programming": "programming and development", "editing": "photo and video editing",
         "office": "office and study", "general": "general use"}


def explain_component(cat: str, comp: dict, req: dict, price, budget) -> str:
    s, w = comp["specs"], LABEL[req["primary"]]
    share = f"{float(price) / float(budget) * 100:.0f}% of your budget"
    if cat == "cpu":
        return (f"{comp['name']} ({s.get('cores', '?')} cores / {s.get('threads', '?')} threads, boost up to "
                f"{s.get('boost_ghz', '?')} GHz) was selected for {w}. It balances core count and clock speed at {share}.")
    if cat == "gpu":
        return (f"{comp['name']} ({s.get('vram_gb', '?')} GB VRAM, {s.get('tbp_w', '?')} W board power) gives the best graphics "
                f"capability the {w} allocation allows at {share}.")
    if cat == "motherboard":
        return (f"{comp['name']} matches the CPU socket ({s.get('socket', '?')}) and memory type ({s.get('ram_type', '?')}), "
                f"with {s.get('ram_slots', '?')} RAM slots for upgrades.")
    if cat == "ram":
        return f"{s.get('capacity_gb', '?')} GB {s.get('ddr', '')} is enough capacity for {w} without overspending ({share})."
    if cat == "storage":
        return f"{s.get('capacity_gb', '?')} GB {str(s.get('interface', '')).upper()} storage gives fast load times for {w} ({share})."
    if cat == "psu":
        return (f"{s.get('watts', '?')} W is the lowest-priced unit that covers the estimated peak power with headroom "
                f"and provides the GPU's required connectors.")
    if cat == "case":
        return f"{comp['name']} supports the selected motherboard size and clears the GPU/cooler dimensions where documented."
    if cat == "cooler":
        return "Selected because the CPU does not ship with a cooler (or needs more cooling) and this one supports the socket and case height."
    return ""


def build_summary(label: str | None, req: dict, scores: dict) -> str:
    w = LABEL[req["primary"]]
    return (f"Scores {scores['workload']:.0f}/100 for {w}, {scores['value']:.0f}/100 for value, "
            f"{scores['budget']:.0f}/100 for budget use, {scores['upgrade']:.0f}/100 for upgrade potential.")
