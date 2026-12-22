// ============================================================================
// DATA KATALOG KAMAR KOSTHUB
// Menyimpan daftar unit kamar beserta spesifikasi, fasilitas, dan harga sewa
// untuk digunakan pada Halaman Katalog Produk dan Halaman Detail Pemesanan.
// ============================================================================

export const CATALOG_UNITS = [
  {
    id: "A01",
    code: "Kamar A01",
    title: "Unit A01 - Deluxe Balcony",
    category: "Tipe Eksklusif",
    floor: "Lantai 2",
    floorDetail: "Kamar A01 • Lantai 2 (View Taman Depan)",
    dimension: "Dimensi: 4 x 4 m",
    sizeSqm: 16,
    type: "Campur",
    available: true,
    price: 1850000,
    locationDesc:
      "Gedung Utama KostHub Sentral, Cilandak Barat, Jakarta Selatan.",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDQIKwBC3X4CnUW4FZO4P_S-KUvehs_BoSFrPvsmulEJ5Q0s9Pd1IapJqoaiskQWP1ztHjdEdFRK5NUSipRe_on3vPwhKlhVXqIJmC-DIx00nNOc2pR_JR1-muhlAqcygJrH1gvuvOEye-gdUoi4sWp_pRwNeWQ5iwO4_db8xuKO47VO5hjML4uLs0wAvAFCIeXdriJ3wJpKYA0I5BSs4VgANz1lZ4xIQx0Zgig1ZM",
    tags: [
      "AC Inverter",
      "KM Dalam + Heater",
      "WiFi 100Mbps",
      "Token Mandiri",
    ],
    detailFacilities: [
      { icon: "ac_unit", label: "AC Inverter 1/2 PK" },
      { icon: "shower", label: "KM Dalam (Water Heater)" },
      { icon: "wifi", label: "High-Speed WiFi 100Mbps" },
      { icon: "balcony", label: "Balkon Privat" },
    ],
  },
  {
    id: "B04",
    code: "Kamar B04",
    title: "Unit B04 - Superior Garden",
    category: "Tipe Superior",
    floor: "Lantai 1",
    floorDetail: "Kamar B04 • Lantai 1 (Akses Taman)",
    dimension: "Dimensi: 3.5 x 3.5 m",
    sizeSqm: 12.25,
    type: "Putri",
    available: false,
    price: 1600000,
    locationDesc:
      "Sayap Taman KostHub Sentral, Cilandak Barat, Jakarta Selatan.",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAlhFMp0OxEomgFxX1F7UWB_nPx_KGHHhEWCjgm5hiTwxy-LVlXoa5jqHKxMjDgKI-Ap6XweXwcuZJl31bGZO5ZOQ6P4RlE6ayyqFPVkDC1sSjWh9MyZcdtCdM-Yee6FJPS0abDNb9OXd-lkUsOZQ3Em5Z03nLB9_XMPXH64vH7qX5yBLszCPotnzOjl0VRGn2oHXo30Zvar18WyN2zLwnT9eKpOPzT-ur7W7k3utE",
    tags: [
      "AC Daikin 1/2 PK",
      "KM Dalam",
      "Smart Lock Kamar",
      "Jendela Kebun",
    ],
    detailFacilities: [
      { icon: "ac_unit", label: "AC Daikin 1/2 PK" },
      { icon: "shower", label: "KM Dalam" },
      { icon: "lock", label: "Smart Lock Kamar" },
      { icon: "park", label: "Jendela Kebun" },
    ],
  },
  {
    id: "C10",
    code: "Kamar C10",
    title: "Unit C10 - VIP Sky Loft",
    category: "Tipe VIP Mezzanine",
    floor: "Lantai 3",
    floorDetail: "Kamar C10 • Lantai 3 (Mezzanine Loft)",
    dimension: "Dimensi: 5 x 4.5 m (Loft)",
    sizeSqm: 22.5,
    type: "Campur",
    available: true,
    price: 2950000,
    locationDesc:
      "Lantai Atas KostHub Sentral, Cilandak Barat, Jakarta Selatan.",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuA-68MMs99ZZ_S0nieK6Ehp30kyA_UZW0v8Mdaltm3l2Vg6Kh6pvwGHGo0zte2sRlgZSLy7GOBx96MmwHBgFiMMXKcQXpotmHuMJuzLUO98PPuWHLWTPjvXMFu7QDMAez9uHTafdCc8Bv0qWthf7Yg0O8-c0eizlYvD_qdyzI2nYotujUSjGNIc9k0xyfzEjQWjRHuSI43ewaAwJ6LzblYpfWA26Bx8H6wYCQ73whM",
    tags: [
      "Smart TV 43 Inch",
      "Water Heater Digital",
      "Kulkas Mini Privat",
      "Meja Kerja L-Shape",
    ],
    detailFacilities: [
      { icon: "tv", label: "Smart TV 43 Inch" },
      { icon: "shower", label: "Water Heater Digital" },
      { icon: "kitchen", label: "Kulkas Mini Privat" },
      { icon: "desk", label: "Meja Kerja L-Shape" },
    ],
  },
  {
    id: "A08",
    code: "Kamar A08",
    title: "Unit A08 - Standard Compact",
    category: "Tipe Standard",
    floor: "Lantai 1",
    floorDetail: "Kamar A08 • Lantai 1 (Sayap Barat)",
    dimension: "Dimensi: 3 x 3 m",
    sizeSqm: 9,
    type: "Putra",
    available: true,
    price: 1400000,
    locationDesc:
      "Gedung Utama KostHub Sentral, Cilandak Barat, Jakarta Selatan.",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCZ6r4bcpKf-Va76SG2dSKja655sT2AakZJF8iWYomQNTLYlyvTjJQSRVu5pakDOdmThRZjuAjiGi6wVMLa94c8X2jWpvta8fShUzh-URhmry0uRSxasVBm5sQldPoCHKHh4ukson47An8v09CqHxRLDph_QlFxkE0kD6DJyiKBTLfyjabHzRJlcQ2UOgZIExk0OoIoq93jkCBDyigaw97naGLIhw23LF78Rg9jBU0",
    tags: [
      "AC 1/2 PK",
      "KM Dalam Shower",
      "Lemari 2 Pintu",
      "WiFi Mesh 100M",
    ],
    detailFacilities: [
      { icon: "ac_unit", label: "AC 1/2 PK" },
      { icon: "shower", label: "KM Dalam Shower" },
      { icon: "door_sliding", label: "Lemari 2 Pintu" },
      { icon: "wifi", label: "WiFi Mesh 100M" },
    ],
  },
  {
    id: "B02",
    code: "Kamar B02",
    title: "Unit B02 - Deluxe Executive",
    category: "Tipe Deluxe",
    floor: "Lantai 2",
    floorDetail: "Kamar B02 • Lantai 2 (Courtyard View)",
    dimension: "Dimensi: 4 x 3.8 m",
    sizeSqm: 15.2,
    type: "Putri",
    available: true,
    price: 2100000,
    locationDesc:
      "Sayap Putri KostHub Sentral, Cilandak Barat, Jakarta Selatan.",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuD9wv7t59MzzBG9Iejx71LGCmiQazUmRMUquEiqyXJrEoTSHXCeUCSMd1Ia2QFHus5KeAz6Z-fyMRVZfrYHEfPVlPe2xZk3YAcwvBZl07kT7s1CLYM48O5wVcEr6bt0NN66wpYwF9bhFz0-_5aH_ruT-nlve_OgD320mxFQ2nDH70p6WwPJ_NFxLC5YgAjOT7VlXbcQtovr_-4vbGEWtet5McoklfQWAbY7Vk7GHCU",
    tags: [
      "Kasur Springbed Queen",
      "Meja Rias LED",
      "Water Heater Ariston",
      "Parkir Mobil Canopy",
    ],
    detailFacilities: [
      { icon: "bed", label: "Kasur Springbed Queen" },
      { icon: "chair", label: "Meja Rias LED" },
      { icon: "shower", label: "Water Heater Ariston" },
      { icon: "directions_car", label: "Parkir Mobil Canopy" },
    ],
  },
  {
    id: "A11",
    code: "Kamar A11",
    title: "Unit A11 - Deluxe Corner View",
    category: "Tipe Deluxe Corner",
    floor: "Lantai 3",
    floorDetail: "Kamar A11 • Lantai 3 (Sudut Kota)",
    dimension: "Dimensi: 4 x 4 m",
    sizeSqm: 16,
    type: "Campur",
    available: false,
    price: 2250000,
    locationDesc:
      "Gedung Utama KostHub Sentral, Cilandak Barat, Jakarta Selatan.",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDJWA-GcvnKG2eI_OU4uHHDAHWNz58Yl5ae8mSZ1R4bq592u8XIFoHvEFAydKA1eo_3SCglD44d8zQ03EeDgw9aytyrtbyfOlBJmGpD_I4n_iOfp-KOHp7T9v231G_Jwow0pSjeg-FchDKXAKIlqlf1qMlmb81QEX1cA_z1XAS3OqE-iIWqkNa9oBigQXuV2LXgJ4s90ztbcDIOi-URUHMm6qC4zJEKsp_dm9UeZRc",
    tags: [
      "View Sudut Kota",
      "AC Inverter 1 PK",
      "KM Dalam Bathtub Mini",
      "Smart Door Key",
    ],
    detailFacilities: [
      { icon: "window", label: "View Sudut Kota" },
      { icon: "ac_unit", label: "AC Inverter 1 PK" },
      { icon: "bathtub", label: "KM Dalam Bathtub Mini" },
      { icon: "key", label: "Smart Door Key" },
    ],
  },
  {
    id: "C03",
    code: "Kamar C03",
    title: "Unit C03 - Japandi Minimalist",
    category: "Tipe Tematik Japandi",
    floor: "Lantai 1",
    floorDetail: "Kamar C03 • Lantai 1 (Sayap Timur)",
    dimension: "Dimensi: 3.5 x 4 m",
    sizeSqm: 14,
    type: "Putra",
    available: true,
    price: 1750000,
    locationDesc:
      "Sayap Putra KostHub Sentral, Cilandak Barat, Jakarta Selatan.",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBQNXiwIFUl7i_NaylMFzx-783ufBIFiQkTAxKiQ1G-3Y1JwMLVNHEk4tjE3Hm-hz_uiWgzlrADyBX4a80Mr-l3IZgtik5LxTRcL8zOjYrkVNqQ1IBdBPd3M5j2OXCIbnLLDr65oCSf0xdAqXP9h2VuDGvlk0-kDuIot-HNfdmBY_eQpRNDQqMHKRj84RG3SydD3qBxS4pjsYOA8tDhlXYaJsS0Yp_rdfXs15d4TWI",
    tags: [
      "Desain Japandi Zen",
      "AC Daikin Silent",
      "KM Dalam Granit",
      "Bebas Jam Malam",
    ],
    detailFacilities: [
      { icon: "weekend", label: "Desain Japandi Zen" },
      { icon: "ac_unit", label: "AC Daikin Silent" },
      { icon: "shower", label: "KM Dalam Granit" },
      { icon: "schedule", label: "Bebas Jam Malam" },
    ],
  },
  {
    id: "B15",
    code: "Kamar B15",
    title: "Unit B15 - Suite Pantry",
    category: "Tipe Suite Pantry",
    floor: "Lantai 2",
    floorDetail: "Kamar B15 • Lantai 2 (Suite Sayap Barat)",
    dimension: "Dimensi: 4.5 x 4 m",
    sizeSqm: 18,
    type: "Campur",
    available: true,
    price: 2400000,
    locationDesc:
      "Gedung Utama KostHub Sentral, Cilandak Barat, Jakarta Selatan.",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuALautNVGQO50PmMO_0n6RXBc0-vzLCqz3nw3M8XuukAd4lrzLe0_26ME54hhzl7wRcvWMkcVTYea8-IB4FZEQOH7CeL8cpcDmx-HUOupfqF5y6u9hiPQ-z11inMz1W7hUq2b6un0tmgkvZ5fbVssUOCKM2KcFmDef-lkuHn9HNeGKyo6m0Xwsznxq3z9Vjf3hiRpX9m97VOy6j4wJBZWzT-NFzCWF5-efa86TRtcg",
    tags: [
      "Sink Pantry Pribadi",
      "AC 1 PK",
      "KM Dalam + Heater",
      "Akses Smart Card",
    ],
    detailFacilities: [
      { icon: "countertops", label: "Sink Pantry Pribadi" },
      { icon: "ac_unit", label: "AC 1 PK" },
      { icon: "shower", label: "KM Dalam + Heater" },
      { icon: "credit_card", label: "Akses Smart Card" },
    ],
  },
];
