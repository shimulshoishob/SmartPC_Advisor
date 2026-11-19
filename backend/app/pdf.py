from io import BytesIO

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

ORDER = ["cpu", "gpu", "motherboard", "ram", "storage", "psu", "case", "cooler"]


def _esc(s):
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def build_pdf(b) -> bytes:
    snap = b.snapshot
    st = getSampleStyleSheet()
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, title=f"SmartPC_Advisor – {b.name}", leftMargin=36, rightMargin=36, topMargin=36, bottomMargin=36)
    small = st["BodyText"].clone("small", fontSize=8, leading=10)
    el = [Paragraph("SmartPC_Advisor – Build Report", st["Title"]), Paragraph(_esc(b.name), st["Heading2"]),
          Paragraph(f"Generated {b.created_at:%Y-%m-%d} · Scoring formula {b.formula_version}", small), Spacer(1, 8)]
    rows = [["Category", "Component", "Key specs", "Price (BDT)", "Recorded", "Source"]]
    for cat in ORDER:
        c = snap["components"].get(cat)
        if not c:
            continue
        specs = ", ".join(f"{k}: {v}" for k, v in list(c["specs"].items())[:5])
        rec = (c.get("price_recorded_at") or "")[:10]
        src = (c.get("price_source") or "") + (" [DEMO]" if c.get("price_is_demo") else "")
        rows.append([cat.upper(), Paragraph(_esc(c["name"]), small), Paragraph(_esc(specs), small),
                     f"{c['price']:,.0f}", rec, Paragraph(_esc(src), small)])
    t = Table(rows, repeatRows=1, colWidths=[55, 115, 170, 60, 55, 85])
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1d1d1f")), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                           ("FONTSIZE", (0, 0), (-1, -1), 8), ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#d2d2d7")),
                           ("VALIGN", (0, 0), (-1, -1), "TOP")]))
    el += [t, Spacer(1, 8), Paragraph(f"<b>Total: ৳{snap['total_price']:,.0f}</b> · Remaining budget: ৳{snap['remaining_budget']:,.0f}".replace("৳", "BDT "), st["BodyText"])]
    cp = snap["compatibility"]
    el += [Paragraph("Compatibility", st["Heading3"]), Paragraph(f"Overall status: <b>{cp['status'].upper()}</b>"
           + (" (verified: every rule evaluated)" if cp["status"] == "compatible" else " (not fully verified)" if cp["status"] != "incompatible" else ""), st["BodyText"])]
    for f in cp["findings"]:
        el.append(Paragraph(f"[{f['status']}] {_esc(f['message'])}", small))
    pw = snap["power"]
    el += [Paragraph("Power estimate (estimate only)", st["Heading3"]),
           Paragraph(f"Estimated peak {pw['estimated_peak_w']} W · Recommended PSU {pw['recommended_psu_w']} W. {_esc(pw['methodology'])}", small),
           Paragraph("Score breakdown", st["Heading3"])]
    sc = snap["scores"]
    el.append(Paragraph(f"Workload {sc['workload']:.0f} · Value {sc['value']:.0f} · Budget use {sc['budget']:.0f} · Upgrade {sc['upgrade']:.0f} · Overall {sc['overall']:.0f} (0–100)", small))
    el.append(Paragraph("Why these components", st["Heading3"]))
    for cat in ORDER:
        c = snap["components"].get(cat)
        if c:
            el.append(Paragraph(f"<b>{cat.upper()}</b>: {_esc(c['why'])}", small))
    el.append(Spacer(1, 6))
    el.append(Paragraph("Prices are values recorded on the dates shown, not live prices. Specifications and prices marked DEMO are placeholders.", small))
    doc.build(el)
    return buf.getvalue()
