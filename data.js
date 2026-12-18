const billData = {
  pln: {
    label: "Listrik PLN",
    customerLabel: "ID Pelanggan",
    samples: ["123456789012", "123456789013", "123456789014", "123456789015", "123456789016"],
    records: {
      "123456789012": { name: "Rizky Pratama", address: "Jl. Melati No. 12, Bandung", period: "November 2026", amount: 245000, penalty: 0, due: "25 Des 2026" },
      "123456789013": { name: "Nadia Putri", address: "Jl. Kenanga No. 8, Jakarta", period: "November 2026", amount: 318500, penalty: 5000, due: "22 Des 2026" },
      "123456789014": { name: "Budi Santoso", address: "Jl. Pahlawan No. 41, Surabaya", period: "November 2026", amount: 172000, penalty: 0, due: "28 Des 2026" },
      "123456789015": { name: "Siti Rahmawati", address: "Jl. Anggrek No. 6, Yogyakarta", period: "November 2026", amount: 425750, penalty: 0, due: "30 Des 2026" },
      "123456789016": { name: "Dimas Saputra", address: "Jl. Diponegoro No. 19, Semarang", period: "November 2026", amount: 286000, penalty: 10000, due: "20 Des 2026" }
    }
  },
  pdam: {
    label: "Air PDAM",
    customerLabel: "Nomor Pelanggan PDAM",
    samples: ["8001234567", "8002345678", "8003456789"],
    records: {
      "8001234567": { name: "Maya Anggraini", address: "Jl. Cendana No. 3, Bandung", period: "November 2026", amount: 96500, penalty: 0, due: "27 Des 2026" },
      "8002345678": { name: "Fajar Hidayat", address: "Jl. Mawar No. 20, Jakarta", period: "November 2026", amount: 128000, penalty: 2500, due: "23 Des 2026" },
      "8003456789": { name: "Dewi Lestari", address: "Jl. Cemara No. 5, Malang", period: "November 2026", amount: 78500, penalty: 0, due: "29 Des 2026" }
    }
  },
  internet: {
    label: "Internet & WiFi",
    customerLabel: "Nomor pelanggan / akun",
    samples: ["8800123456", "8800234567", "8800345678"],
    records: {
      "8800123456": { name: "Andi Wijaya", address: "Jl. Gatot Subroto No. 10, Jakarta", period: "Desember 2026", amount: 345000, penalty: 0, due: "24 Des 2026" },
      "8800234567": { name: "Lina Kurnia", address: "Jl. Sukajadi No. 17, Bandung", period: "Desember 2026", amount: 275000, penalty: 15000, due: "19 Des 2026" },
      "8800345678": { name: "Rafi Firmansyah", address: "Jl. Pandanaran No. 27, Semarang", period: "Desember 2026", amount: 415000, penalty: 0, due: "26 Des 2026" }
    }
  },
  seminar: {
    label: "Seminar / Event",
    customerLabel: "Nomor referensi tiket",
    samples: ["SEMINAR2026A", "EVENTWEB2026B", "TIKETKULIAH03"],
    records: {
      "SEMINAR2026A": { name: "Riski", address: "Seminar Web Technology · Bandung", period: "Tiket peserta reguler", amount: 150000, penalty: 0, due: "31 Des 2026" },
      "EVENTWEB2026B": { name: "Nadia Putri", address: "Webinar Digital Future · Online", period: "Tiket early bird", amount: 85000, penalty: 0, due: "21 Des 2026" },
      "TIKETKULIAH03": { name: "Rizky Pratama", address: "Seminar Karier IT · Jakarta", period: "Tiket mahasiswa", amount: 125000, penalty: 0, due: "29 Des 2026" }
    }
  }
};

const tuitionData = {
  "202310000001": {
    name: "Riski",
    program: "S1 Sistem Informasi",
    semester: "Ganjil 2026/2027",
    installments: [
      { id: "SPP-2026-001", desc: "SPP Semester Ganjil 2026/2027 · Cicilan 1", amount: 2500000, status: "unpaid" },
      { id: "SPP-2026-002", desc: "SPP Semester Ganjil 2026/2027 · Cicilan 2", amount: 2500000, status: "unpaid" },
      { id: "SPP-2026-003", desc: "SPP Semester Ganjil 2026/2027 · Cicilan 3", amount: 2500000, status: "paid" },
      { id: "SPP-2026-004", desc: "SPP Semester Ganjil 2026/2027 · Cicilan 4", amount: 2500000, status: "unpaid" },
      { id: "SPP-2026-005", desc: "Biaya UTS · Semester 20261", amount: 450000, status: "unpaid" },
      { id: "SPP-2026-006", desc: "Biaya UAS · Semester 20261", amount: 450000, status: "unpaid" },
      { id: "SPP-2026-007", desc: "Praktikum & laboratorium", amount: 350000, status: "paid" },
      { id: "SPP-2026-008", desc: "Dana kemahasiswaan", amount: 150000, status: "unpaid" }
    ]
  },
  "202310000002": {
    name: "Nadia Putri",
    program: "S1 Manajemen",
    semester: "Ganjil 2026/2027",
    installments: [
      { id: "SPP-2026-101", desc: "SPP Semester Ganjil 2026/2027 · Cicilan 1", amount: 2200000, status: "paid" },
      { id: "SPP-2026-102", desc: "SPP Semester Ganjil 2026/2027 · Cicilan 2", amount: 2200000, status: "unpaid" },
      { id: "SPP-2026-103", desc: "SPP Semester Ganjil 2026/2027 · Cicilan 3", amount: 2200000, status: "unpaid" },
      { id: "SPP-2026-104", desc: "SPP Semester Ganjil 2026/2027 · Cicilan 4", amount: 2200000, status: "unpaid" },
      { id: "SPP-2026-105", desc: "Biaya UTS · Semester 20261", amount: 400000, status: "unpaid" },
      { id: "SPP-2026-106", desc: "Biaya UAS · Semester 20261", amount: 400000, status: "unpaid" },
      { id: "SPP-2026-107", desc: "Praktikum & laboratorium", amount: 300000, status: "paid" },
      { id: "SPP-2026-108", desc: "Dana kemahasiswaan", amount: 150000, status: "unpaid" }
    ]
  },
  "202310000003": {
    name: "Rizky Pratama",
    program: "S1 Teknik Informatika",
    semester: "Ganjil 2026/2027",
    installments: [
      { id: "SPP-2026-201", desc: "SPP Semester Ganjil 2026/2027 · Cicilan 1", amount: 2750000, status: "unpaid" },
      { id: "SPP-2026-202", desc: "SPP Semester Ganjil 2026/2027 · Cicilan 2", amount: 2750000, status: "unpaid" },
      { id: "SPP-2026-203", desc: "SPP Semester Ganjil 2026/2027 · Cicilan 3", amount: 2750000, status: "paid" },
      { id: "SPP-2026-204", desc: "SPP Semester Ganjil 2026/2027 · Cicilan 4", amount: 2750000, status: "unpaid" },
      { id: "SPP-2026-205", desc: "Biaya UTS · Semester 20261", amount: 500000, status: "unpaid" },
      { id: "SPP-2026-206", desc: "Biaya UAS · Semester 20261", amount: 500000, status: "unpaid" },
      { id: "SPP-2026-207", desc: "Praktikum & laboratorium", amount: 400000, status: "paid" },
      { id: "SPP-2026-208", desc: "Dana kemahasiswaan", amount: 175000, status: "unpaid" }
    ]
  }
};

const mobileProviders = [
  { id: "telkomsel", name: "Telkomsel", mark: "t", prefixes: ["0811", "0812", "0813", "0821", "0822", "0823", "0851", "0852", "0853"] },
  { id: "xl", name: "XL Axiata", mark: "XL", prefixes: ["0817", "0818", "0819", "0859", "0877", "0878"] },
  { id: "indosat", name: "Indosat Ooredoo", mark: "IM3", prefixes: ["0814", "0815", "0816", "0855", "0856", "0857", "0858"] },
  { id: "tri", name: "Tri (3)", mark: "3", prefixes: ["0895", "0896", "0897", "0898", "0899"] },
  { id: "smartfren", name: "Smartfren", mark: "SF", prefixes: ["0881", "0882", "0883", "0884", "0885", "0886", "0887", "0888", "0889"] },
  { id: "axis", name: "AXIS", mark: "AX", prefixes: ["0831", "0832", "0833", "0838"] }
];

const topupProducts = {
  pulsa: [
    { id: "pulsa-10", name: "Rp10.000", amount: 10000, price: 12000 },
    { id: "pulsa-25", name: "Rp25.000", amount: 25000, price: 27000 },
    { id: "pulsa-50", name: "Rp50.000", amount: 50000, price: 52000 },
    { id: "pulsa-100", name: "Rp100.000", amount: 100000, price: 102000 },
    { id: "pulsa-200", name: "Rp200.000", amount: 200000, price: 202000 }
  ],
  data: [
    { id: "data-5", name: "5 GB · 7 hari", amount: 0, price: 18000 },
    { id: "data-12", name: "12 GB · 30 hari", amount: 0, price: 45000 },
    { id: "data-20", name: "20 GB · 30 hari", amount: 0, price: 65000 },
    { id: "data-35", name: "35 GB · 30 hari", amount: 0, price: 95000 },
    { id: "data-60", name: "60 GB · 30 hari", amount: 0, price: 135000 }
  ]
};
