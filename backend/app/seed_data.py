"""DEMO CATALOG — DRAFT DATA, NOT ADMIN-VERIFIED.

Specs were entered from general knowledge of public manufacturer specifications and have NOT been
checked against product pages by an administrator. Fields we were unsure about are omitted (=UNKNOWN).
Per-model GPU length is omitted for partner cards because it varies by partner model.
Prices below are PLACEHOLDERS for demonstrating the UI/engine; they are NOT retailer prices and are
only loaded when DEMO_MODE=true. No per-product URLs are included: none were verified.
"""
SOURCES = {  # real manufacturer home pages (no deep links)
    "AMD": "https://www.amd.com", "Intel": "https://www.intel.com", "NVIDIA": "https://www.nvidia.com",
    "Gigabyte": "https://www.gigabyte.com", "MSI": "https://www.msi.com", "Kingston": "https://www.kingston.com",
    "Corsair": "https://www.corsair.com", "Crucial": "https://www.crucial.com", "WD": "https://www.westerndigital.com",
    "Cooler Master": "https://www.coolermaster.com", "DeepCool": "https://www.deepcool.com",
    "Thermalright": "https://www.thermalright.com", "NZXT": "https://nzxt.com", "Fractal Design": "https://www.fractal-design.com",
    "ASUS": "https://www.asus.com", "ASRock": "https://www.asrock.com", "G.Skill": "https://www.gskill.com",
    "Samsung": "https://www.samsung.com", "Montech": "https://www.montechpc.com", "Lian Li": "https://lian-li.com",
    "Arctic": "https://www.arctic.de",
}

AM4, AM5, L17 = "AM4", "AM5", "LGA1700"
D4, D5 = ["DDR4"], ["DDR5"]
# (category, brand, model, specs, demo_price_bdt)
CATALOG = [
    ("cpu", "AMD", "Ryzen 5 5600", dict(socket=AM4, series="Ryzen 5000", cores=6, threads=12, base_ghz=3.5, boost_ghz=4.4, tdp_w=65, igpu=False, memory_types=D4, stock_cooler=True), 12500),
    ("cpu", "AMD", "Ryzen 5 5600G", dict(socket=AM4, series="Ryzen 5000", cores=6, threads=12, base_ghz=3.9, boost_ghz=4.4, tdp_w=65, igpu=True, memory_types=D4, stock_cooler=True), 14500),
    ("cpu", "AMD", "Ryzen 7 5700X", dict(socket=AM4, series="Ryzen 5000", cores=8, threads=16, base_ghz=3.4, boost_ghz=4.6, tdp_w=65, igpu=False, memory_types=D4, stock_cooler=False), 17500),
    ("cpu", "AMD", "Ryzen 5 7600", dict(socket=AM5, series="Ryzen 7000", cores=6, threads=12, base_ghz=3.8, boost_ghz=5.1, tdp_w=65, igpu=True, memory_types=D5, stock_cooler=True), 24500),
    ("cpu", "AMD", "Ryzen 7 7700", dict(socket=AM5, series="Ryzen 7000", cores=8, threads=16, base_ghz=3.8, boost_ghz=5.3, tdp_w=65, igpu=True, memory_types=D5, stock_cooler=True), 31500),
    ("cpu", "AMD", "Ryzen 7 7800X3D", dict(socket=AM5, series="Ryzen 7000", cores=8, threads=16, base_ghz=4.2, boost_ghz=5.0, tdp_w=120, igpu=True, memory_types=D5, stock_cooler=False), 46000),
    ("cpu", "AMD", "Ryzen 9 7900", dict(socket=AM5, series="Ryzen 7000", cores=12, threads=24, base_ghz=3.7, boost_ghz=5.4, tdp_w=65, igpu=True, memory_types=D5, stock_cooler=True), 42000),
    ("cpu", "Intel", "Core i3-12100F", dict(socket=L17, series="12th Gen", cores=4, threads=8, base_ghz=3.3, boost_ghz=4.3, tdp_w=58, max_power_w=89, igpu=False, memory_types=["DDR4", "DDR5"], stock_cooler=True), 8500),
    ("cpu", "Intel", "Core i5-12400F", dict(socket=L17, series="12th Gen", cores=6, threads=12, base_ghz=2.5, boost_ghz=4.4, tdp_w=65, max_power_w=117, igpu=False, memory_types=["DDR4", "DDR5"], stock_cooler=True), 14500),
    ("cpu", "Intel", "Core i5-13400F", dict(socket=L17, series="13th Gen", cores=10, threads=16, base_ghz=2.5, boost_ghz=4.6, tdp_w=65, max_power_w=148, igpu=False, memory_types=["DDR4", "DDR5"], stock_cooler=True), 24000),
    ("cpu", "Intel", "Core i5-14600K", dict(socket=L17, series="14th Gen", cores=14, threads=20, base_ghz=3.5, boost_ghz=5.3, tdp_w=125, max_power_w=181, igpu=True, memory_types=["DDR4", "DDR5"], stock_cooler=False), 36500),

    ("gpu", "NVIDIA", "GeForce RTX 3050 8GB (reference spec)", dict(vram_gb=8, memory_type="GDDR6", tbp_w=130, fp32_tflops=9.1), 28000),
    ("gpu", "NVIDIA", "GeForce RTX 4060 (reference spec)", dict(vram_gb=8, memory_type="GDDR6", tbp_w=115, fp32_tflops=15.1, power_connectors=["8pin"]), 42000),
    ("gpu", "NVIDIA", "GeForce RTX 4060 Ti 8GB (reference spec)", dict(vram_gb=8, memory_type="GDDR6", tbp_w=160, fp32_tflops=22.1, power_connectors=["8pin"]), 55000),
    ("gpu", "NVIDIA", "GeForce RTX 4070 Founders Edition", dict(vram_gb=12, memory_type="GDDR6X", length_mm=244, slots=2.0, tbp_w=200, fp32_tflops=29.1, power_connectors=["12vhpwr"]), 78000),
    ("gpu", "NVIDIA", "GeForce RTX 4070 SUPER Founders Edition", dict(vram_gb=12, memory_type="GDDR6X", length_mm=244, slots=2.0, tbp_w=220, fp32_tflops=35.5, power_connectors=["12vhpwr"]), 88000),
    ("gpu", "NVIDIA", "GeForce RTX 4080 SUPER Founders Edition", dict(vram_gb=16, memory_type="GDDR6X", length_mm=304, slots=3.0, tbp_w=320, fp32_tflops=52.2, power_connectors=["12vhpwr"]), 148000),
    ("gpu", "AMD", "Radeon RX 6600 (reference spec)", dict(vram_gb=8, memory_type="GDDR6", tbp_w=132, fp32_tflops=8.9, power_connectors=["8pin"]), 27500),
    ("gpu", "AMD", "Radeon RX 7600 (reference spec)", dict(vram_gb=8, memory_type="GDDR6", tbp_w=165, fp32_tflops=21.5, power_connectors=["8pin"]), 36000),
    ("gpu", "AMD", "Radeon RX 7700 XT (reference spec)", dict(vram_gb=12, memory_type="GDDR6", tbp_w=245, fp32_tflops=35.2, power_connectors=["8pin", "8pin"]), 58000),
    ("gpu", "AMD", "Radeon RX 7800 XT (reference spec)", dict(vram_gb=16, memory_type="GDDR6", tbp_w=263, fp32_tflops=37.3, power_connectors=["8pin", "8pin"]), 72000),

    ("motherboard", "Gigabyte", "B450M DS3H V2", dict(socket=AM4, chipset="B450", form_factor="Micro-ATX", ram_type="DDR4", ram_slots=4, max_ram_gb=64, max_ram_mhz=3200, m2_slots=1, sata_ports=4, wifi=False, supported_cpu_series=["Ryzen 3000", "Ryzen 5000"], bios_update_cpu_series=["Ryzen 5000"]), 8500),
    ("motherboard", "MSI", "B550M PRO-VDH WIFI", dict(socket=AM4, chipset="B550", form_factor="Micro-ATX", ram_type="DDR4", ram_slots=4, max_ram_gb=128, max_ram_mhz=3200, m2_slots=2, sata_ports=6, wifi=True, supported_cpu_series=["Ryzen 3000", "Ryzen 5000"]), 12500),
    ("motherboard", "Gigabyte", "B650M DS3H", dict(socket=AM5, chipset="B650", form_factor="Micro-ATX", ram_type="DDR5", ram_slots=4, max_ram_gb=192, max_ram_mhz=5200, m2_slots=2, sata_ports=4, wifi=False, supported_cpu_series=["Ryzen 7000", "Ryzen 9000"], bios_update_cpu_series=["Ryzen 9000"]), 15500),
    ("motherboard", "MSI", "PRO B650M-A WIFI", dict(socket=AM5, chipset="B650", form_factor="Micro-ATX", ram_type="DDR5", ram_slots=4, max_ram_gb=192, max_ram_mhz=5200, m2_slots=2, sata_ports=4, wifi=True, supported_cpu_series=["Ryzen 7000", "Ryzen 9000"], bios_update_cpu_series=["Ryzen 9000"]), 19500),
    ("motherboard", "Gigabyte", "B760M DS3H DDR4", dict(socket=L17, chipset="B760", form_factor="Micro-ATX", ram_type="DDR4", ram_slots=4, max_ram_gb=128, max_ram_mhz=3200, m2_slots=2, sata_ports=4, wifi=False, supported_cpu_series=["12th Gen", "13th Gen", "14th Gen"]), 13000),
    ("motherboard", "MSI", "PRO Z790-P WIFI", dict(socket=L17, chipset="Z790", form_factor="ATX", ram_type="DDR5", ram_slots=4, max_ram_gb=192, max_ram_mhz=5600, m2_slots=3, sata_ports=6, wifi=True, supported_cpu_series=["12th Gen", "13th Gen", "14th Gen"]), 27500),

    ("ram", "Kingston", "FURY Beast 16GB (2x8GB) DDR4-3200", dict(ddr="DDR4", capacity_gb=16, modules=2, speed_mhz=3200, cl=16, dimm_type="DIMM", rgb=False), 3800),
    ("ram", "Corsair", "Vengeance LPX 32GB (2x16GB) DDR4-3200", dict(ddr="DDR4", capacity_gb=32, modules=2, speed_mhz=3200, cl=16, dimm_type="DIMM", rgb=False), 7500),
    ("ram", "Kingston", "FURY Beast 16GB (2x8GB) DDR5-5600", dict(ddr="DDR5", capacity_gb=16, modules=2, speed_mhz=5600, cl=40, dimm_type="DIMM", rgb=False), 5200),
    ("ram", "Kingston", "FURY Beast 32GB (2x16GB) DDR5-5600", dict(ddr="DDR5", capacity_gb=32, modules=2, speed_mhz=5600, cl=40, dimm_type="DIMM", rgb=False), 9500),
    ("ram", "Corsair", "Vengeance 32GB (2x16GB) DDR5-5600 CL36", dict(ddr="DDR5", capacity_gb=32, modules=2, speed_mhz=5600, cl=36, dimm_type="DIMM", rgb=False), 10500),

    ("storage", "Kingston", "NV2 500GB NVMe", dict(kind="ssd", interface="nvme", capacity_gb=500, form_factor="M.2 2280", read_mbps=3500, write_mbps=2100), 3600),
    ("storage", "Kingston", "NV2 1TB NVMe", dict(kind="ssd", interface="nvme", capacity_gb=1000, form_factor="M.2 2280", read_mbps=3500, write_mbps=2100), 5800),
    ("storage", "Kingston", "NV2 2TB NVMe", dict(kind="ssd", interface="nvme", capacity_gb=2000, form_factor="M.2 2280", read_mbps=3500, write_mbps=2800), 11500),
    ("storage", "WD", "Blue SN580 1TB NVMe", dict(kind="ssd", interface="nvme", capacity_gb=1000, form_factor="M.2 2280", read_mbps=4150, write_mbps=4150), 6400),
    ("storage", "Crucial", "MX500 500GB SATA", dict(kind="ssd", interface="sata", capacity_gb=500, form_factor="2.5", read_mbps=560, write_mbps=510), 4500),

    ("psu", "Corsair", "CV550", dict(watts=550, efficiency="80 Plus Bronze", form_factor="ATX", connectors=dict(pcie_8pin=2, eps_8pin=1)), 4800),
    ("psu", "Corsair", "CV650", dict(watts=650, efficiency="80 Plus Bronze", form_factor="ATX", connectors=dict(pcie_8pin=2, eps_8pin=1)), 5800),
    ("psu", "Cooler Master", "MWE 650 Bronze V2", dict(watts=650, efficiency="80 Plus Bronze", form_factor="ATX"), 6800),
    ("psu", "Corsair", "RM750e", dict(watts=750, efficiency="80 Plus Gold", form_factor="ATX", connectors=dict(pcie_8pin=4, **{"12vhpwr": 1}, eps_8pin=2)), 11500),
    ("psu", "Corsair", "RM850e", dict(watts=850, efficiency="80 Plus Gold", form_factor="ATX", connectors=dict(pcie_8pin=4, **{"12vhpwr": 1}, eps_8pin=2)), 14000),

    ("case", "Corsair", "4000D Airflow", dict(supported_forms=["ATX", "Micro-ATX", "Mini-ITX"], max_gpu_mm=360, max_cooler_mm=170, psu_form="ATX", rgb=False), 8500),
    ("case", "NZXT", "H510", dict(supported_forms=["ATX", "Micro-ATX", "Mini-ITX"], max_gpu_mm=381, max_cooler_mm=165, psu_form="ATX", rgb=False), 7500),
    ("case", "Cooler Master", "MasterBox Q300L", dict(supported_forms=["Micro-ATX", "Mini-ITX"], max_gpu_mm=360, max_cooler_mm=159, psu_form="ATX", rgb=False), 4800),
    ("case", "Fractal Design", "Pop Air", dict(supported_forms=["ATX", "Micro-ATX", "Mini-ITX"], max_gpu_mm=405, max_cooler_mm=170, psu_form="ATX", rgb=False), 9500),

    ("cooler", "DeepCool", "AK400", dict(sockets=[AM4, AM5, L17], tdp_rating_w=220, height_mm=155, type="air"), 2500),
    ("cooler", "DeepCool", "AK620", dict(sockets=[AM4, AM5, L17], tdp_rating_w=260, height_mm=160, type="air"), 5200),
    ("cooler", "Thermalright", "Peerless Assassin 120 SE", dict(sockets=[AM4, AM5, L17], tdp_rating_w=260, height_mm=155, type="air"), 3300),
    ("cooler", "Cooler Master", "Hyper 212 Black Edition", dict(sockets=[AM4, AM5, L17], height_mm=158, type="air"), 3000),
]

# Second batch (components 51-100), appended so that existing components keep their numbers.
# Same rules as above: drafts to be verified, unsure fields omitted, placeholder prices.
AM5_SERIES = dict(supported_cpu_series=["Ryzen 7000", "Ryzen 9000"], bios_update_cpu_series=["Ryzen 9000"])
LGA_SERIES = dict(supported_cpu_series=["12th Gen", "13th Gen", "14th Gen"])
ANY_SOCKET = [AM4, AM5, L17]


def _cpu(brand, model, socket, series, cores, threads, base, boost, tdp, igpu, cooler, price, max_w=None):
    specs = dict(socket=socket, series=series, cores=cores, threads=threads, base_ghz=base, boost_ghz=boost, tdp_w=tdp,
                 igpu=igpu, memory_types=D4 if socket == AM4 else D5 if socket == AM5 else ["DDR4", "DDR5"], stock_cooler=cooler)
    if max_w:
        specs["max_power_w"] = max_w
    return ("cpu", brand, model, specs, price)


def _ram(brand, model, ddr, gb, speed, price, **more):
    return ("ram", brand, model, dict(ddr=ddr, capacity_gb=gb, modules=2, speed_mhz=speed, dimm_type="DIMM", **more), price)


def _ssd(brand, model, gb, read, write, price):
    return ("storage", brand, model, dict(kind="ssd", interface="nvme", capacity_gb=gb, form_factor="M.2 2280",
                                          read_mbps=read, write_mbps=write, pcie_gen=4), price)


CATALOG += [
    _cpu("AMD", "Ryzen 5 5500", AM4, "Ryzen 5000", 6, 12, 3.6, 4.2, 65, False, True, 8500),
    _cpu("AMD", "Ryzen 5 7500F", AM5, "Ryzen 7000", 6, 12, 3.7, 5.0, 65, False, True, 17500),
    _cpu("AMD", "Ryzen 7 5700X3D", AM4, "Ryzen 5000", 8, 16, 3.0, 4.1, 105, False, False, 28000),
    _cpu("AMD", "Ryzen 9 7950X3D", AM5, "Ryzen 7000", 16, 32, 4.2, 5.7, 120, True, False, 72000),
    _cpu("AMD", "Ryzen 5 9600X", AM5, "Ryzen 9000", 6, 12, 3.9, 5.4, 65, True, False, 29000),
    _cpu("AMD", "Ryzen 7 9700X", AM5, "Ryzen 9000", 8, 16, 3.8, 5.5, 65, True, False, 38000),
    _cpu("AMD", "Ryzen 7 9800X3D", AM5, "Ryzen 9000", 8, 16, 4.7, 5.2, 120, True, False, 62000),
    _cpu("Intel", "Core i3-14100F", L17, "14th Gen", 4, 8, 3.5, 4.7, 58, False, True, 10500, max_w=110),
    _cpu("Intel", "Core i7-14700K", L17, "14th Gen", 20, 28, 3.4, 5.6, 125, True, False, 48000, max_w=253),
    _cpu("Intel", "Core i9-14900K", L17, "14th Gen", 24, 32, 3.2, 6.0, 125, True, False, 62000, max_w=253),

    # "(reference spec)": partner cards differ in length, so none is recorded
    ("gpu", "NVIDIA", "GeForce RTX 3060 12GB (reference spec)", dict(vram_gb=12, memory_type="GDDR6", tbp_w=170, fp32_tflops=12.7), 34000),
    ("gpu", "NVIDIA", "GeForce RTX 4060 Ti 16GB (reference spec)", dict(vram_gb=16, memory_type="GDDR6", tbp_w=165, fp32_tflops=22.1, power_connectors=["8pin"]), 62000),
    ("gpu", "NVIDIA", "GeForce RTX 4070 Ti SUPER (reference spec)", dict(vram_gb=16, memory_type="GDDR6X", tbp_w=285, fp32_tflops=44.1, power_connectors=["12vhpwr"]), 105000),
    ("gpu", "NVIDIA", "GeForce RTX 4090 Founders Edition", dict(vram_gb=24, memory_type="GDDR6X", length_mm=304, slots=3.0, tbp_w=450, fp32_tflops=82.6, power_connectors=["12vhpwr"]), 255000),
    ("gpu", "AMD", "Radeon RX 6750 XT (reference spec)", dict(vram_gb=12, memory_type="GDDR6", tbp_w=250, fp32_tflops=13.3, power_connectors=["8pin", "6pin"]), 40000),
    ("gpu", "AMD", "Radeon RX 7900 GRE (reference spec)", dict(vram_gb=16, memory_type="GDDR6", tbp_w=260, fp32_tflops=46.0, power_connectors=["8pin", "8pin"]), 76000),
    ("gpu", "AMD", "Radeon RX 7900 XTX (reference spec)", dict(vram_gb=24, memory_type="GDDR6", tbp_w=355, fp32_tflops=61.4, power_connectors=["8pin", "8pin"]), 130000),
    ("gpu", "Intel", "Arc B580 12GB (reference spec)", dict(vram_gb=12, memory_type="GDDR6", tbp_w=190, fp32_tflops=13.7, power_connectors=["8pin"]), 35000),

    ("motherboard", "ASUS", "TUF GAMING B550-PLUS WIFI II", dict(socket=AM4, chipset="B550", form_factor="ATX", ram_type="DDR4", ram_slots=4, max_ram_gb=128, max_ram_mhz=4866, m2_slots=2, m2_pcie_gen=4, sata_ports=6, wifi=True, supported_cpu_series=["Ryzen 3000", "Ryzen 5000"]), 17500),
    ("motherboard", "ASRock", "B650M Pro RS WiFi", dict(socket=AM5, chipset="B650", form_factor="Micro-ATX", ram_type="DDR5", ram_slots=4, max_ram_mhz=7200, m2_slots=3, sata_ports=4, wifi=True, **AM5_SERIES), 17000),
    ("motherboard", "MSI", "MAG B650 TOMAHAWK WIFI", dict(socket=AM5, chipset="B650", form_factor="ATX", ram_type="DDR5", ram_slots=4, max_ram_gb=256, max_ram_mhz=7600, m2_slots=3, m2_pcie_gen=4, sata_ports=6, wifi=True, m2_sharing_note="M2_3 shares bandwidth with the PCI_E2 slot and runs at x2 when both are used.", **AM5_SERIES), 26000),
    ("motherboard", "Gigabyte", "B650 AORUS ELITE AX", dict(socket=AM5, chipset="B650", form_factor="ATX", ram_type="DDR5", ram_slots=4, m2_slots=3, sata_ports=4, wifi=True, **AM5_SERIES), 25000),
    ("motherboard", "MSI", "MAG X670E TOMAHAWK WIFI", dict(socket=AM5, chipset="X670E", form_factor="ATX", ram_type="DDR5", ram_slots=4, max_ram_mhz=7800, m2_slots=4, m2_pcie_gen=5, sata_ports=4, wifi=True, m2_sharing_note="M2_4 shares bandwidth with the PCI_E4 slot and runs at x2 when that slot is used.", **AM5_SERIES), 36000),
    ("motherboard", "MSI", "PRO B760M-A WIFI", dict(socket=L17, chipset="B760", form_factor="Micro-ATX", ram_type="DDR5", ram_slots=4, max_ram_mhz=6000, m2_slots=2, m2_pcie_gen=4, sata_ports=4, wifi=True, bios_update_cpu_series=["14th Gen"], m2_sharing_note="A SATA drive in M2_2 disables one SATA port.", **LGA_SERIES), 19000),
    ("motherboard", "ASUS", "ROG STRIX B650E-I GAMING WIFI", dict(socket=AM5, chipset="B650E", form_factor="Mini-ITX", ram_type="DDR5", ram_slots=2, m2_slots=2, m2_pcie_gen=5, wifi=True, **AM5_SERIES), 34000),

    _ram("G.Skill", "Ripjaws V 16GB (2x8GB) DDR4-3600", "DDR4", 16, 3600, 4500, rgb=False, height_mm=42),
    _ram("Corsair", "Vengeance RGB Pro 32GB (2x16GB) DDR4-3600", "DDR4", 32, 3600, 9500, rgb=True, height_mm=51),
    _ram("G.Skill", "Flare X5 32GB (2x16GB) DDR5-6000 CL30", "DDR5", 32, 6000, 12500, cl=30, rgb=False, height_mm=33),
    _ram("G.Skill", "Trident Z5 Neo RGB 32GB (2x16GB) DDR5-6000 CL30", "DDR5", 32, 6000, 14000, cl=30, rgb=True),
    _ram("Corsair", "Vengeance RGB 32GB (2x16GB) DDR5-6000 CL30", "DDR5", 32, 6000, 13500, cl=30, rgb=True),
    _ram("Corsair", "Vengeance 64GB (2x32GB) DDR5-6000 CL30", "DDR5", 64, 6000, 22000, cl=30, rgb=False),

    _ssd("Crucial", "P3 Plus 1TB NVMe", 1000, 5000, 3600, 6200),
    _ssd("Crucial", "P3 Plus 2TB NVMe", 2000, 5000, 4200, 11000),
    _ssd("Samsung", "980 PRO 1TB NVMe", 1000, 7000, 5000, 10500),
    _ssd("Samsung", "990 PRO 2TB NVMe", 2000, 7450, 6900, 20000),
    _ssd("WD", "Black SN850X 1TB NVMe", 1000, 7300, 6300, 10000),
    _ssd("WD", "Black SN850X 2TB NVMe", 2000, 7300, 6600, 17500),

    ("psu", "MSI", "MAG A650BN 650W", dict(watts=650, efficiency="80 Plus Bronze", form_factor="ATX", connectors=dict(pcie_8pin=2, eps_8pin=1)), 5500),
    ("psu", "MSI", "MAG A750GL PCIE5 750W", dict(watts=750, efficiency="80 Plus Gold", form_factor="ATX", connectors=dict(pcie_8pin=3, eps_8pin=2, **{"12vhpwr": 1})), 10500),
    ("psu", "MSI", "MAG A850GL PCIE5 850W", dict(watts=850, efficiency="80 Plus Gold", form_factor="ATX", connectors=dict(pcie_8pin=4, eps_8pin=2, **{"12vhpwr": 1})), 12500),
    # revisions list different PCIe counts; the lowest is recorded
    ("psu", "Corsair", "RM1000e", dict(watts=1000, efficiency="80 Plus Gold", form_factor="ATX", connectors=dict(pcie_8pin=3, eps_8pin=2, **{"12vhpwr": 1})), 17500),
    ("psu", "Corsair", "SF750", dict(watts=750, efficiency="80 Plus Platinum", form_factor="SFX", connectors=dict(pcie_8pin=2, **{"12vhpwr": 1})), 18500),

    ("case", "Montech", "AIR 903 MAX", dict(supported_forms=["ATX", "Micro-ATX", "Mini-ITX"], max_gpu_mm=400, max_cooler_mm=180, max_radiator_mm=360, psu_form="ATX"), 8500),
    ("case", "NZXT", "H5 Flow", dict(supported_forms=["ATX", "Micro-ATX", "Mini-ITX"], max_gpu_mm=410, max_cooler_mm=170, max_radiator_mm=360, psu_form="ATX"), 9500),
    ("case", "Lian Li", "Lancool 216", dict(supported_forms=["ATX", "Micro-ATX", "Mini-ITX"], max_gpu_mm=392, max_cooler_mm=180, max_radiator_mm=360, psu_form="ATX"), 11500),
    ("case", "Lian Li", "O11 Dynamic EVO", dict(supported_forms=["ATX", "Micro-ATX", "Mini-ITX"], max_gpu_mm=426, max_cooler_mm=167, max_radiator_mm=360, psu_form="ATX"), 16500),

    ("cooler", "Thermalright", "Phantom Spirit 120 SE", dict(sockets=ANY_SOCKET, height_mm=154, type="air"), 3800),
    ("cooler", "Arctic", "Liquid Freezer III 240", dict(sockets=ANY_SOCKET, type="liquid", radiator_mm=240), 9500),
    ("cooler", "Arctic", "Liquid Freezer III 360", dict(sockets=ANY_SOCKET, type="liquid", radiator_mm=360), 12500),
    ("cooler", "NZXT", "Kraken 240", dict(sockets=ANY_SOCKET, type="liquid", radiator_mm=240), 17500),
]
