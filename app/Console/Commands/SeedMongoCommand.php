<?php

namespace App\Console\Commands;

use App\Models\Mongo\MaintenanceReport;
use App\Models\Mongo\MongoUser;
use App\Models\Mongo\Room;
use App\Models\Mongo\SystemNotification;
use App\Models\Mongo\Technician;
use App\Models\Mongo\Transaction;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class SeedMongoCommand extends Command
{
    protected $signature = 'ngekostin:seed {--fresh : Clear existing NgeKost-In MongoDB collections before seeding}';
    protected $description = 'Create MongoDB indexes and seed initial NgeKost-In data';

    public function handle(): int
    {
        $this->info('Connecting to MongoDB: '.config('database.connections.mongodb.database'));
        $db = DB::connection('mongodb')->getMongoDB();
        $db->command(['ping' => 1]);
        $this->info('MongoDB ping successful!');

        if ($this->option('fresh')) {
            foreach (['users', 'rooms', 'transactions', 'maintenance_reports', 'technicians', 'notifications', 'surveys'] as $col) {
                $db->selectCollection($col)->drop();
            }
            $this->warn('Cleared existing collections.');
        }

        // Create indexes per PDF NFR
        $db->selectCollection('users')->createIndex(['email' => 1], ['unique' => true]);
        $db->selectCollection('users')->createIndex(['role' => 1]);
        $db->selectCollection('rooms')->createIndex(['room_number' => 1], ['unique' => true]);
        $db->selectCollection('rooms')->createIndex(['status' => 1]);
        $db->selectCollection('rooms')->createIndex(['floor' => 1]);
        $db->selectCollection('transactions')->createIndex(['order_id' => 1], ['unique' => true]);
        $db->selectCollection('transactions')->createIndex(['user_id' => 1]);
        $db->selectCollection('transactions')->createIndex(['room_id' => 1]);
        $db->selectCollection('transactions')->createIndex(['status' => 1]);
        $db->selectCollection('maintenance_reports')->createIndex(['user_id' => 1]);
        $db->selectCollection('maintenance_reports')->createIndex(['room_id' => 1]);
        $db->selectCollection('maintenance_reports')->createIndex(['status' => 1]);
        $db->selectCollection('notifications')->createIndex(['user_id' => 1]);
        $db->selectCollection('notifications')->createIndex(['target_role' => 1]);
        $this->info('Indexes created.');

        // 1. Seed Users
        $admin = MongoUser::firstOrCreate(
            ['email' => 'admin@ngekostin.id'],
            [
                'name' => 'Pemilik Kost (Admin)',
                'phone' => '+62 812-0000-0001',
                'password' => Hash::make('admin12345'),
                'role' => 'admin',
                'member_code' => 'ADM-001',
                'occupation' => 'Pemilik & Pengelola NgeKost-In',
                'id_card_status' => 'Verified',
                'status' => 'Aktif',
            ]
        );

        $dimas = MongoUser::firstOrCreate(
            ['email' => 'dimas.setiawan@techcorp.co.id'],
            [
                'name' => 'Dimas Setiawan',
                'phone' => '+62 812-3490-8812',
                'password' => Hash::make('penghuni123'),
                'role' => 'tenant',
                'nik' => '3174092508960002',
                'address_ktp' => 'Jl. Cempaka Putih Timur No. 14, Jakarta Pusat, DKI Jakarta',
                'emergency_relation' => 'Ibu Kandung',
                'emergency_name' => 'Ny. Ratna Sulistyowati',
                'emergency_phone' => '+62 813-8822-0941',
                'emergency_contact' => '+62 813-8822-0941',
                'id_card_status' => 'Verified',
                'occupation' => 'Karyawan Swasta • Jakarta',
                'member_code' => 'KST-2024-089',
                'room_code' => 'A02',
                'contract_number' => 'KTR/202407/A02-09',
                'lease_start_date' => now()->subMonths(5),
                'lease_end_date' => now()->addMonths(7),
                'status' => 'Aktif',
                'avatar_url' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuDMSs9UN6yyzNXT9MAJSGcs3-yesMVk_tuUOFR3HFrc0LEZJcQMLssxIh01p1ow3UTMHYu2YvBcStS00zJx4Zrs4Eg61JJzXF_8p14E9oLD6cvq5Pua32MITwv1C5BVT5oCbeqRWh7KiHZLn_QxDwFusSPhPIpTRpjwJbCCpgNJc5pbVHyydnvJG7lduPCKrBAI5x8bn4n3kSBPP1Ljm1IBjCXOr6wEoWoeV4NZd7o',
            ]
        );

        $nabila = MongoUser::firstOrCreate(
            ['email' => 'nabila.annisa@ui.ac.id'],
            [
                'name' => 'Nabila Annisa',
                'phone' => '+62 813-9081-3321',
                'password' => Hash::make('penghuni123'),
                'role' => 'tenant',
                'nik' => '3273014502010004',
                'address_ktp' => 'Jl. Dago Atas No. 22, Bandung',
                'emergency_relation' => 'Ayah Kandung',
                'emergency_name' => 'Bpk. Hendra Annisa',
                'emergency_phone' => '+62 812-2211-9088',
                'emergency_contact' => '+62 812-2211-9088',
                'id_card_status' => 'Verified',
                'occupation' => 'Mahasiswi Magister • Bandung',
                'member_code' => 'KST-2024-090',
                'room_code' => 'B04',
                'contract_number' => 'KTR/202409/B04-12',
                'lease_start_date' => now()->subMonths(3),
                'lease_end_date' => now()->addMonths(9),
                'status' => 'Aktif',
            ]
        );

        $siti = MongoUser::firstOrCreate(
            ['email' => 'siti.lestari@klinik.id'],
            [
                'name' => 'Siti Lestari',
                'phone' => '+62 819-3329-8711',
                'password' => Hash::make('penghuni123'),
                'role' => 'tenant',
                'nik' => '3374015508990001',
                'address_ktp' => 'Jl. Pandanaran No. 5, Semarang',
                'emergency_relation' => 'Ibu Kandung',
                'emergency_name' => 'Ibu Sumarti',
                'emergency_phone' => '+62 819-1112-3344',
                'emergency_contact' => '+62 819-1112-3344',
                'id_card_status' => 'Pending Review',
                'occupation' => 'Bidan Klinik • Semarang',
                'member_code' => 'KST-2024-091',
                'room_code' => 'B02',
                'contract_number' => 'KTR/202410/B02-15',
                'lease_start_date' => now()->subMonths(2),
                'lease_end_date' => now()->addMonths(10),
                'status' => 'Aktif',
            ]
        );

        // 2. Seed 24 Rooms across 3 floors
        $roomSeeds = [
            // Lantai 1 (Eksekutif)
            ['room_number' => 'A01', 'title' => 'Unit A01 - Deluxe Balcony', 'category' => 'Tipe Eksklusif', 'type' => 'Eksekutif', 'gender_type' => 'Campur', 'floor' => 'Lantai 1', 'size' => '4 x 4 m', 'size_sqm' => 16, 'price' => 1850000, 'status' => 'Tersedia', 'tenant' => null, 'featured' => true, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuDQIKwBC3X4CnUW4FZO4P_S-KUvehs_BoSFrPvsmulEJ5Q0s9Pd1IapJqoaiskQWP1ztHjdEdFRK5NUSipRe_on3vPwhKlhVXqIJmC-DIx00nNOc2pR_JR1-muhlAqcygJrH1gvuvOEye-gdUoi4sWp_pRwNeWQ5iwO4_db8xuKO47VO5hjML4uLs0wAvAFCIeXdriJ3wJpKYA0I5BSs4VgANz1lZ4xIQx0Zgig1ZM', 'facilities' => ['AC Inverter', 'KM Dalam + Heater', 'WiFi 100Mbps', 'Token Mandiri']],
            ['room_number' => 'A02', 'title' => 'Unit A02 - Eksekutif Taman', 'category' => 'Tipe Eksekutif', 'type' => 'Eksekutif', 'gender_type' => 'Campur', 'floor' => 'Lantai 1', 'size' => '4 x 5 m', 'size_sqm' => 20, 'price' => 2100000, 'status' => 'Penuh', 'tenant' => 'Dimas Setiawan', 'tenant_id' => (string) $dimas->_id, 'featured' => false, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuAlhFMp0OxEomgFxX1F7UWB_nPx_KGHHhEWCjgm5hiTwxy-LVlXoa5jqHKxMjDgKI-Ap6XweXwcuZJl31bGZO5ZOQ6P4RlE6ayyqFPVkDC1sSjWh9MyZcdtCdM-Yee6FJPS0abDNb9OXd-lkUsOZQ3Em5Z03nLB9_XMPXH64vH7qX5yBLszCPotnzOjl0VRGn2oHXo30Zvar18WyN2zLwnT9eKpOPzT-ur7W7k3utE', 'facilities' => ['AC', 'KM Dalam', 'Lemari', 'Meja Belajar']],
            ['room_number' => 'A03', 'title' => 'Unit A03 - Eksekutif Barat', 'category' => 'Tipe Eksekutif', 'type' => 'Eksekutif', 'gender_type' => 'Campur', 'floor' => 'Lantai 1', 'size' => '4 x 5 m', 'size_sqm' => 20, 'price' => 2100000, 'status' => 'Penuh', 'tenant' => 'Rina Kusuma', 'featured' => false, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuD9wv7t59MzzBG9Iejx71LGCmiQazUmRMUquEiqyXJrEoTSHXCeUCSMd1Ia2QFHus5KeAz6Z-fyMRVZfrYHEfPVlPe2xZk3YAcwvBZl07kT7s1CLYM48O5wVcEr6bt0NN66wpYwF9bhFz0-_5aH_ruT-nlve_OgD320mxFQ2nDH70p6WwPJ_NFxLC5YgAjOT7VlXbcQtovr_-4vbGEWtet5McoklfQWAbY7Vk7GHCU', 'facilities' => ['AC', 'KM Dalam', 'Lemari', 'Meja Belajar']],
            ['room_number' => 'A04', 'title' => 'Unit A04 - Eksekutif Sudut', 'category' => 'Tipe Eksekutif', 'type' => 'Eksekutif', 'gender_type' => 'Putra', 'floor' => 'Lantai 1', 'size' => '4 x 5 m', 'size_sqm' => 20, 'price' => 2100000, 'status' => 'Penuh', 'tenant' => 'Fajar Sidiq', 'featured' => false, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuCZ6r4bcpKf-Va76SG2dSKja655sT2AakZJF8iWYomQNTLYlyvTjJQSRVu5pakDOdmThRZjuAjiGi6wVMLa94c8X2jWpvta8fShUzh-URhmry0uRSxasVBm5sQldPoCHKHh4ukson47An8v09CqHxRLDph_QlFxkE0kD6DJyiKBTLfyjabHzRJlcQ2UOgZIExk0OoIoq93jkCBDyigaw97naGLIhw23LF78Rg9jBU0', 'facilities' => ['AC', 'KM Dalam', 'Lemari', 'Meja Belajar']],
            ['room_number' => 'A05', 'title' => 'Unit A05 - Suite Pantry', 'category' => 'Tipe Suite Pantry', 'type' => 'Eksekutif', 'gender_type' => 'Campur', 'floor' => 'Lantai 1', 'size' => '4.5 x 4 m', 'size_sqm' => 18, 'price' => 2400000, 'status' => 'Tersedia', 'tenant' => null, 'featured' => true, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuALautNVGQO50PmMO_0n6RXBc0-vzLCqz3nw3M8XuukAd4lrzLe0_26ME54hhzl7wRcvWMkcVTYea8-IB4FZEQOH7CeL8cpcDmx-HUOupfqF5y6u9hiPQ-z11inMz1W7hUq2b6un0tmgkvZ5fbVssUOCKM2KcFmDef-lkuHn9HNeGKyo6m0Xwsznxq3z9Vjf3hiRpX9m97VOy6j4wJBZWzT-NFzCWF5-efa86TRtcg', 'facilities' => ['Sink Pantry Pribadi', 'AC 1 PK', 'KM Dalam + Heater', 'Akses Smart Card']],
            ['room_number' => 'A06', 'title' => 'Unit A06 - Eksekutif Tengah', 'category' => 'Tipe Eksekutif', 'type' => 'Eksekutif', 'gender_type' => 'Campur', 'floor' => 'Lantai 1', 'size' => '4 x 4 m', 'size_sqm' => 16, 'price' => 2100000, 'status' => 'Penuh', 'tenant' => 'Taufik H.', 'featured' => false, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuDQIKwBC3X4CnUW4FZO4P_S-KUvehs_BoSFrPvsmulEJ5Q0s9Pd1IapJqoaiskQWP1ztHjdEdFRK5NUSipRe_on3vPwhKlhVXqIJmC-DIx00nNOc2pR_JR1-muhlAqcygJrH1gvuvOEye-gdUoi4sWp_pRwNeWQ5iwO4_db8xuKO47VO5hjML4uLs0wAvAFCIeXdriJ3wJpKYA0I5BSs4VgANz1lZ4xIQx0Zgig1ZM', 'facilities' => ['AC', 'KM Dalam', 'WiFi']],
            ['room_number' => 'A07', 'title' => 'Unit A07 - Eksekutif Timur', 'category' => 'Tipe Eksekutif', 'type' => 'Eksekutif', 'gender_type' => 'Putri', 'floor' => 'Lantai 1', 'size' => '4 x 4 m', 'size_sqm' => 16, 'price' => 2100000, 'status' => 'Penuh', 'tenant' => 'Lestari Anisa', 'featured' => false, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuD9wv7t59MzzBG9Iejx71LGCmiQazUmRMUquEiqyXJrEoTSHXCeUCSMd1Ia2QFHus5KeAz6Z-fyMRVZfrYHEfPVlPe2xZk3YAcwvBZl07kT7s1CLYM48O5wVcEr6bt0NN66wpYwF9bhFz0-_5aH_ruT-nlve_OgD320mxFQ2nDH70p6WwPJ_NFxLC5YgAjOT7VlXbcQtovr_-4vbGEWtet5McoklfQWAbY7Vk7GHCU', 'facilities' => ['AC', 'KM Dalam', 'WiFi']],
            ['room_number' => 'A08', 'title' => 'Unit A08 - Standard Compact', 'category' => 'Tipe Standard', 'type' => 'Standard', 'gender_type' => 'Putra', 'floor' => 'Lantai 1', 'size' => '3 x 3 m', 'size_sqm' => 9, 'price' => 1400000, 'status' => 'Tersedia', 'tenant' => null, 'featured' => true, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuCZ6r4bcpKf-Va76SG2dSKja655sT2AakZJF8iWYomQNTLYlyvTjJQSRVu5pakDOdmThRZjuAjiGi6wVMLa94c8X2jWpvta8fShUzh-URhmry0uRSxasVBm5sQldPoCHKHh4ukson47An8v09CqHxRLDph_QlFxkE0kD6DJyiKBTLfyjabHzRJlcQ2UOgZIExk0OoIoq93jkCBDyigaw97naGLIhw23LF78Rg9jBU0', 'facilities' => ['AC 1/2 PK', 'KM Dalam Shower', 'Lemari 2 Pintu', 'WiFi Mesh 100M']],

            // Lantai 2 (Deluxe AC Queen)
            ['room_number' => 'B01', 'title' => 'Unit B01 - Deluxe AC Queen', 'category' => 'Tipe Deluxe', 'type' => 'Deluxe AC Queen', 'gender_type' => 'Campur', 'floor' => 'Lantai 2', 'size' => '3.5 x 4 m', 'size_sqm' => 14, 'price' => 1850000, 'status' => 'Penuh', 'tenant' => 'Hendra Gunawan', 'featured' => false, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuDQIKwBC3X4CnUW4FZO4P_S-KUvehs_BoSFrPvsmulEJ5Q0s9Pd1IapJqoaiskQWP1ztHjdEdFRK5NUSipRe_on3vPwhKlhVXqIJmC-DIx00nNOc2pR_JR1-muhlAqcygJrH1gvuvOEye-gdUoi4sWp_pRwNeWQ5iwO4_db8xuKO47VO5hjML4uLs0wAvAFCIeXdriJ3wJpKYA0I5BSs4VgANz1lZ4xIQx0Zgig1ZM', 'facilities' => ['AC', 'KM Dalam', 'Lemari']],
            ['room_number' => 'B02', 'title' => 'Unit B02 - Deluxe Executive', 'category' => 'Tipe Deluxe', 'type' => 'Deluxe AC Queen', 'gender_type' => 'Putri', 'floor' => 'Lantai 2', 'size' => '4 x 3.8 m', 'size_sqm' => 15.2, 'price' => 2100000, 'status' => 'Penuh', 'tenant' => 'Siti Lestari', 'tenant_id' => (string) $siti->_id, 'featured' => true, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuD9wv7t59MzzBG9Iejx71LGCmiQazUmRMUquEiqyXJrEoTSHXCeUCSMd1Ia2QFHus5KeAz6Z-fyMRVZfrYHEfPVlPe2xZk3YAcwvBZl07kT7s1CLYM48O5wVcEr6bt0NN66wpYwF9bhFz0-_5aH_ruT-nlve_OgD320mxFQ2nDH70p6WwPJ_NFxLC5YgAjOT7VlXbcQtovr_-4vbGEWtet5McoklfQWAbY7Vk7GHCU', 'facilities' => ['Kasur Springbed Queen', 'Meja Rias LED', 'Water Heater Ariston', 'Parkir Mobil Canopy']],
            ['room_number' => 'B03', 'title' => 'Unit B03 - Deluxe AC Queen', 'category' => 'Tipe Deluxe', 'type' => 'Deluxe AC Queen', 'gender_type' => 'Putri', 'floor' => 'Lantai 2', 'size' => '3.5 x 4 m', 'size_sqm' => 14, 'price' => 1850000, 'status' => 'Penuh', 'tenant' => 'Maya Putri', 'featured' => false, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuAlhFMp0OxEomgFxX1F7UWB_nPx_KGHHhEWCjgm5hiTwxy-LVlXoa5jqHKxMjDgKI-Ap6XweXwcuZJl31bGZO5ZOQ6P4RlE6ayyqFPVkDC1sSjWh9MyZcdtCdM-Yee6FJPS0abDNb9OXd-lkUsOZQ3Em5Z03nLB9_XMPXH64vH7qX5yBLszCPotnzOjl0VRGn2oHXo30Zvar18WyN2zLwnT9eKpOPzT-ur7W7k3utE', 'facilities' => ['AC', 'KM Dalam', 'Lemari']],
            ['room_number' => 'B04', 'title' => 'Unit B04 - Superior Garden', 'category' => 'Tipe Superior', 'type' => 'Superior', 'gender_type' => 'Putri', 'floor' => 'Lantai 2', 'size' => '3.5 x 3.5 m', 'size_sqm' => 12.25, 'price' => 1600000, 'status' => 'Penuh', 'tenant' => 'Nabila Annisa', 'tenant_id' => (string) $nabila->_id, 'featured' => true, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuAlhFMp0OxEomgFxX1F7UWB_nPx_KGHHhEWCjgm5hiTwxy-LVlXoa5jqHKxMjDgKI-Ap6XweXwcuZJl31bGZO5ZOQ6P4RlE6ayyqFPVkDC1sSjWh9MyZcdtCdM-Yee6FJPS0abDNb9OXd-lkUsOZQ3Em5Z03nLB9_XMPXH64vH7qX5yBLszCPotnzOjl0VRGn2oHXo30Zvar18WyN2zLwnT9eKpOPzT-ur7W7k3utE', 'facilities' => ['AC Daikin 1/2 PK', 'KM Dalam', 'Smart Lock Kamar', 'Jendela Kebun']],
            ['room_number' => 'B05', 'title' => 'Unit B05 - Deluxe AC Queen', 'category' => 'Tipe Deluxe', 'type' => 'Deluxe AC Queen', 'gender_type' => 'Campur', 'floor' => 'Lantai 2', 'size' => '3.5 x 4 m', 'size_sqm' => 14, 'price' => 1850000, 'status' => 'Penuh', 'tenant' => 'Eko Prabowo', 'featured' => false, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuD9wv7t59MzzBG9Iejx71LGCmiQazUmRMUquEiqyXJrEoTSHXCeUCSMd1Ia2QFHus5KeAz6Z-fyMRVZfrYHEfPVlPe2xZk3YAcwvBZl07kT7s1CLYM48O5wVcEr6bt0NN66wpYwF9bhFz0-_5aH_ruT-nlve_OgD320mxFQ2nDH70p6WwPJ_NFxLC5YgAjOT7VlXbcQtovr_-4vbGEWtet5McoklfQWAbY7Vk7GHCU', 'facilities' => ['AC', 'KM Dalam', 'Lemari']],
            ['room_number' => 'B06', 'title' => 'Unit B06 - Deluxe Courtyard', 'category' => 'Tipe Deluxe', 'type' => 'Deluxe AC Queen', 'gender_type' => 'Campur', 'floor' => 'Lantai 2', 'size' => '4 x 4 m', 'size_sqm' => 16, 'price' => 1850000, 'status' => 'Tersedia', 'tenant' => null, 'featured' => true, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuDJWA-GcvnKG2eI_OU4uHHDAHWNz58Yl5ae8mSZ1R4bq592u8XIFoHvEFAydKA1eo_3SCglD44d8zQ03EeDgw9aytyrtbyfOlBJmGpD_I4n_iOfp-KOHp7T9v231G_Jwow0pSjeg-FchDKXAKIlqlf1qMlmb81QEX1cA_z1XAS3OqE-iIWqkNa9oBigQXuV2LXgJ4s90ztbcDIOi-URUHMm6qC4zJEKsp_dm9UeZRc', 'facilities' => ['View Sudut Kota', 'AC Inverter 1 PK', 'KM Dalam + Heater', 'Smart Door Key']],
            ['room_number' => 'B07', 'title' => 'Unit B07 - Deluxe AC Queen', 'category' => 'Tipe Deluxe', 'type' => 'Deluxe AC Queen', 'gender_type' => 'Putra', 'floor' => 'Lantai 2', 'size' => '3.5 x 4 m', 'size_sqm' => 14, 'price' => 1850000, 'status' => 'Penuh', 'tenant' => 'Bayu Segara', 'featured' => false, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuDQIKwBC3X4CnUW4FZO4P_S-KUvehs_BoSFrPvsmulEJ5Q0s9Pd1IapJqoaiskQWP1ztHjdEdFRK5NUSipRe_on3vPwhKlhVXqIJmC-DIx00nNOc2pR_JR1-muhlAqcygJrH1gvuvOEye-gdUoi4sWp_pRwNeWQ5iwO4_db8xuKO47VO5hjML4uLs0wAvAFCIeXdriJ3wJpKYA0I5BSs4VgANz1lZ4xIQx0Zgig1ZM', 'facilities' => ['AC', 'KM Dalam', 'WiFi']],
            ['room_number' => 'B08', 'title' => 'Unit B08 - Deluxe AC Queen', 'category' => 'Tipe Deluxe', 'type' => 'Deluxe AC Queen', 'gender_type' => 'Putri', 'floor' => 'Lantai 2', 'size' => '3.5 x 4 m', 'size_sqm' => 14, 'price' => 1850000, 'status' => 'Penuh', 'tenant' => 'Vina Melati', 'featured' => false, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuAlhFMp0OxEomgFxX1F7UWB_nPx_KGHHhEWCjgm5hiTwxy-LVlXoa5jqHKxMjDgKI-Ap6XweXwcuZJl31bGZO5ZOQ6P4RlE6ayyqFPVkDC1sSjWh9MyZcdtCdM-Yee6FJPS0abDNb9OXd-lkUsOZQ3Em5Z03nLB9_XMPXH64vH7qX5yBLszCPotnzOjl0VRGn2oHXo30Zvar18WyN2zLwnT9eKpOPzT-ur7W7k3utE', 'facilities' => ['AC', 'KM Dalam', 'WiFi']],

            // Lantai 3 (VIP & Japandi)
            ['room_number' => 'C01', 'title' => 'Unit C01 - VIP Sky Loft', 'category' => 'Tipe VIP Mezzanine', 'type' => 'VIP Sky Loft', 'gender_type' => 'Campur', 'floor' => 'Lantai 3', 'size' => '5 x 4.5 m (Loft)', 'size_sqm' => 22.5, 'price' => 2950000, 'status' => 'Tersedia', 'tenant' => null, 'featured' => true, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuA-68MMs99ZZ_S0nieK6Ehp30kyA_UZW0v8Mdaltm3l2Vg6Kh6pvwGHGo0zte2sRlgZSLy7GOBx96MmwHBgFiMMXKcQXpotmHuMJuzLUO98PPuWHLWTPjvXMFu7QDMAez9uHTafdCc8Bv0qWthf7Yg0O8-c0eizlYvD_qdyzI2nYotujUSjGNIc9k0xyfzEjQWjRHuSI43ewaAwJ6LzblYpfWA26Bx8H6wYCQ73whM', 'facilities' => ['Smart TV 43 Inch', 'Water Heater Digital', 'Kulkas Mini Privat', 'Meja Kerja L-Shape']],
            ['room_number' => 'C02', 'title' => 'Unit C02 - Standar Balkon', 'category' => 'Tipe Standard', 'type' => 'Standar Balkon', 'gender_type' => 'Campur', 'floor' => 'Lantai 3', 'size' => '3 x 4 m', 'size_sqm' => 12, 'price' => 1650000, 'status' => 'Penuh', 'tenant' => 'Nadia Z.', 'featured' => false, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuBQNXiwIFUl7i_NaylMFzx-783ufBIFiQkTAxKiQ1G-3Y1JwMLVNHEk4tjE3Hm-hz_uiWgzlrADyBX4a80Mr-l3IZgtik5LxTRcL8zOjYrkVNqQ1IBdBPd3M5j2OXCIbnLLDr65oCSf0xdAqXP9h2VuDGvlk0-kDuIot-HNfdmBY_eQpRNDQqMHKRj84RG3SydD3qBxS4pjsYOA8tDhlXYaJsS0Yp_rdfXs15d4TWI', 'facilities' => ['AC', 'KM Dalam', 'Balkon']],
            ['room_number' => 'C03', 'title' => 'Unit C03 - Japandi Minimalist', 'category' => 'Tipe Tematik Japandi', 'type' => 'Standar Balkon', 'gender_type' => 'Putra', 'floor' => 'Lantai 3', 'size' => '3.5 x 4 m', 'size_sqm' => 14, 'price' => 1750000, 'status' => 'Tersedia', 'tenant' => null, 'featured' => true, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuBQNXiwIFUl7i_NaylMFzx-783ufBIFiQkTAxKiQ1G-3Y1JwMLVNHEk4tjE3Hm-hz_uiWgzlrADyBX4a80Mr-l3IZgtik5LxTRcL8zOjYrkVNqQ1IBdBPd3M5j2OXCIbnLLDr65oCSf0xdAqXP9h2VuDGvlk0-kDuIot-HNfdmBY_eQpRNDQqMHKRj84RG3SydD3qBxS4pjsYOA8tDhlXYaJsS0Yp_rdfXs15d4TWI', 'facilities' => ['Desain Japandi Zen', 'AC Daikin Silent', 'KM Dalam Granit', 'Bebas Jam Malam']],
            ['room_number' => 'C04', 'title' => 'Unit C04 - Standar Balkon', 'category' => 'Tipe Standard', 'type' => 'Standar Balkon', 'gender_type' => 'Putra', 'floor' => 'Lantai 3', 'size' => '3 x 4 m', 'size_sqm' => 12, 'price' => 1650000, 'status' => 'Penuh', 'tenant' => 'Reza Kurnia', 'featured' => false, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuCZ6r4bcpKf-Va76SG2dSKja655sT2AakZJF8iWYomQNTLYlyvTjJQSRVu5pakDOdmThRZjuAjiGi6wVMLa94c8X2jWpvta8fShUzh-URhmry0uRSxasVBm5sQldPoCHKHh4ukson47An8v09CqHxRLDph_QlFxkE0kD6DJyiKBTLfyjabHzRJlcQ2UOgZIExk0OoIoq93jkCBDyigaw97naGLIhw23LF78Rg9jBU0', 'facilities' => ['AC', 'KM Dalam', 'WiFi']],
            ['room_number' => 'C05', 'title' => 'Unit C05 - Standar Balkon', 'category' => 'Tipe Standard', 'type' => 'Standar Balkon', 'gender_type' => 'Campur', 'floor' => 'Lantai 3', 'size' => '3 x 4 m', 'size_sqm' => 12, 'price' => 1650000, 'status' => 'Maintenance', 'tenant' => null, 'note' => 'Servis AC (Tiket #TK-882)', 'featured' => false, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuDQIKwBC3X4CnUW4FZO4P_S-KUvehs_BoSFrPvsmulEJ5Q0s9Pd1IapJqoaiskQWP1ztHjdEdFRK5NUSipRe_on3vPwhKlhVXqIJmC-DIx00nNOc2pR_JR1-muhlAqcygJrH1gvuvOEye-gdUoi4sWp_pRwNeWQ5iwO4_db8xuKO47VO5hjML4uLs0wAvAFCIeXdriJ3wJpKYA0I5BSs4VgANz1lZ4xIQx0Zgig1ZM', 'facilities' => ['AC', 'KM Dalam', 'Balkon']],
            ['room_number' => 'C06', 'title' => 'Unit C06 - Standar Balkon', 'category' => 'Tipe Standard', 'type' => 'Standar Balkon', 'gender_type' => 'Putra', 'floor' => 'Lantai 3', 'size' => '3 x 4 m', 'size_sqm' => 12, 'price' => 1650000, 'status' => 'Penuh', 'tenant' => 'Farhan Alif', 'featured' => false, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuBQNXiwIFUl7i_NaylMFzx-783ufBIFiQkTAxKiQ1G-3Y1JwMLVNHEk4tjE3Hm-hz_uiWgzlrADyBX4a80Mr-l3IZgtik5LxTRcL8zOjYrkVNqQ1IBdBPd3M5j2OXCIbnLLDr65oCSf0xdAqXP9h2VuDGvlk0-kDuIot-HNfdmBY_eQpRNDQqMHKRj84RG3SydD3qBxS4pjsYOA8tDhlXYaJsS0Yp_rdfXs15d4TWI', 'facilities' => ['AC', 'KM Dalam', 'WiFi']],
            ['room_number' => 'C07', 'title' => 'Unit C07 - Standar Balkon', 'category' => 'Tipe Standard', 'type' => 'Standar Balkon', 'gender_type' => 'Putri', 'floor' => 'Lantai 3', 'size' => '3 x 4 m', 'size_sqm' => 12, 'price' => 1650000, 'status' => 'Penuh', 'tenant' => 'Dewi Lestari', 'featured' => false, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuAlhFMp0OxEomgFxX1F7UWB_nPx_KGHHhEWCjgm5hiTwxy-LVlXoa5jqHKxMjDgKI-Ap6XweXwcuZJl31bGZO5ZOQ6P4RlE6ayyqFPVkDC1sSjWh9MyZcdtCdM-Yee6FJPS0abDNb9OXd-lkUsOZQ3Em5Z03nLB9_XMPXH64vH7qX5yBLszCPotnzOjl0VRGn2oHXo30Zvar18WyN2zLwnT9eKpOPzT-ur7W7k3utE', 'facilities' => ['AC', 'KM Dalam', 'WiFi']],
            ['room_number' => 'C08', 'title' => 'Unit C08 - Standar Balkon', 'category' => 'Tipe Standard', 'type' => 'Standar Balkon', 'gender_type' => 'Putra', 'floor' => 'Lantai 3', 'size' => '3 x 4 m', 'size_sqm' => 12, 'price' => 1650000, 'status' => 'Penuh', 'tenant' => 'Gilang R.', 'featured' => false, 'image' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuCZ6r4bcpKf-Va76SG2dSKja655sT2AakZJF8iWYomQNTLYlyvTjJQSRVu5pakDOdmThRZjuAjiGi6wVMLa94c8X2jWpvta8fShUzh-URhmry0uRSxasVBm5sQldPoCHKHh4ukson47An8v09CqHxRLDph_QlFxkE0kD6DJyiKBTLfyjabHzRJlcQ2UOgZIExk0OoIoq93jkCBDyigaw97naGLIhw23LF78Rg9jBU0', 'facilities' => ['AC', 'KM Dalam', 'WiFi']],
        ];

        $roomsByCode = [];
        foreach ($roomSeeds as $r) {
            $room = Room::firstOrCreate(
                ['room_number' => $r['room_number']],
                [
                    'title' => $r['title'],
                    'category' => $r['category'],
                    'type' => $r['type'],
                    'gender_type' => $r['gender_type'],
                    'floor' => $r['floor'],
                    'floor_detail' => 'Kamar '.$r['room_number'].' • '.$r['floor'],
                    'dimension' => 'Dimensi: '.$r['size'],
                    'size_sqm' => $r['size_sqm'],
                    'facilities' => $r['facilities'],
                    'detail_facilities' => array_map(fn ($f) => ['icon' => 'check_circle', 'label' => $f], $r['facilities']),
                    'pricing' => [
                        'daily' => (int) round($r['price'] / 25),
                        'weekly' => (int) round($r['price'] / 3.5),
                        'monthly' => $r['price'],
                    ],
                    'status' => $r['status'],
                    'images' => [$r['image']],
                    'location_desc' => 'Gedung Utama NgeKost-In Sentral, Cilandak Barat, Jakarta Selatan.',
                    'note' => $r['note'] ?? '',
                    'current_tenant_id' => $r['tenant_id'] ?? null,
                    'current_tenant_name' => $r['tenant'] ?? null,
                    'is_catalog_featured' => $r['featured'],
                ]
            );
            $roomsByCode[$r['room_number']] = $room;
        }

        // Attach room_id to seeded users
        if (isset($roomsByCode['A02'])) {
            $dimas->room_id = (string) $roomsByCode['A02']->_id;
            $dimas->save();
        }
        if (isset($roomsByCode['B04'])) {
            $nabila->room_id = (string) $roomsByCode['B04']->_id;
            $nabila->save();
        }
        if (isset($roomsByCode['B02'])) {
            $siti->room_id = (string) $roomsByCode['B02']->_id;
            $siti->save();
        }

        // 3. Seed Technicians
        $techSeeds = [
            ['name' => 'Pak Joko Santoso', 'short_name' => 'Pak Joko', 'initials' => 'PJ', 'specialty' => 'Spesialis AC, Kulkas & Kelistrikan (HVAC)', 'short_specialty' => 'Spesialis HVAC', 'phone_display' => '0812-8765-4321', 'wa_number' => '6281287654321', 'avatar_class' => 'bg-primary-fixed text-on-primary-fixed'],
            ['name' => 'Pak Supardi Rohman', 'short_name' => 'Pak Supardi', 'initials' => 'SR', 'specialty' => 'Ahli Sanitasi, Pompa Air & Pipa Gedung', 'short_specialty' => 'Ahli Sanitasi & Pipa', 'phone_display' => '0857-1234-9870', 'wa_number' => '6285712349870', 'avatar_class' => 'bg-secondary-container text-on-secondary-container'],
            ['name' => 'Mas Hendra Kurniawan', 'short_name' => 'Mas Hendra', 'initials' => 'HK', 'specialty' => 'Tukang Kayu, Kunci Digital & Pintu/Jendela', 'short_specialty' => 'Pertukangan & Kunci', 'phone_display' => '0813-9012-3456', 'wa_number' => '6281390123456', 'avatar_class' => 'bg-surface-container-high text-tertiary'],
            ['name' => 'Kang Asep Hidayat', 'short_name' => 'Kang Asep', 'initials' => 'AH', 'specialty' => 'Cat Dinding, Waterproofing & Atap Bocor', 'short_specialty' => 'Cat & Struktur', 'phone_display' => '0821-4567-8901', 'wa_number' => '6282145678901', 'avatar_class' => 'bg-surface-container text-primary'],
        ];
        $techs = [];
        foreach ($techSeeds as $t) {
            $techs[] = Technician::firstOrCreate(
                ['name' => $t['name']],
                array_merge($t, [
                    'partnership' => 'Teknisi Perorangan / Mitra Langganan',
                    'location' => 'Jakarta Selatan',
                ])
            );
        }

        // 4. Seed Transactions
        if (Transaction::count() === 0) {
            $monthsBack = [4, 3, 2, 1];
            foreach ($monthsBack as $m) {
                $dt = now()->subMonths($m);
                Transaction::create([
                    'invoice_number' => 'INV-'.$dt->format('Ym').'-001',
                    'order_id' => 'NGK-SEED-'.$dt->format('Ym').'-A02',
                    'user_id' => (string) $dimas->_id,
                    'user_name' => $dimas->name,
                    'room_id' => (string) $roomsByCode['A02']->_id,
                    'room_code' => 'A02',
                    'room_title' => $roomsByCode['A02']->title,
                    'description' => 'Sewa Kamar '.$dt->translatedFormat('F Y'),
                    'period_months' => 1,
                    'gross_amount' => 2100000,
                    'discount_rate' => 0,
                    'discount_amount' => 0,
                    'amount' => 2100000,
                    'start_date' => $dt->copy()->startOfMonth(),
                    'end_date' => $dt->copy()->endOfMonth(),
                    'payment_method' => 'midtrans',
                    'payment_channel' => $m % 2 === 0 ? 'BCA Virtual Account' : 'QRIS Instan',
                    'status' => 'Lunas',
                    'paid_at' => $dt->copy()->addDays(5),
                ]);
            }

            // Active pending manual transfer (for admin verification modal demo)
            Transaction::create([
                'invoice_number' => 'INV-'.now()->format('Ym').'-M02',
                'order_id' => 'NGK-SEED-MANUAL-B02',
                'user_id' => (string) $siti->_id,
                'user_name' => $siti->name,
                'room_id' => (string) $roomsByCode['B02']->_id,
                'room_code' => 'B02',
                'room_title' => $roomsByCode['B02']->title,
                'description' => 'Sewa Kamar '.now()->translatedFormat('F Y'),
                'period_months' => 1,
                'gross_amount' => 2100000,
                'discount_rate' => 0,
                'discount_amount' => 0,
                'amount' => 2100000,
                'start_date' => now()->startOfMonth(),
                'end_date' => now()->endOfMonth(),
                'payment_method' => 'manual',
                'payment_channel' => 'Bank Mandiri (137-00-1928371-2)',
                'bank_name' => 'Bank Mandiri',
                'account_name' => 'Siti Lestari',
                'payment_proof_url' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuCrVQCl4GCSKl6gcZw1sVX1gkTcaPDjRSk5mbYHodyVmhXELvDfJYfDJnsv7KYi0lRR0jr7bIidQhZ9Hbz0o8r7PdTSyFpXHVL4rC2HxN-B7QxtrERXAxEEXLGQUgpHXlKmUxrZ1lBwneApHjNFhdKLgp0LEm4LlYO8XgNFCosXmVaukgBDd2tIHMODi1hCuclp7_4vaqxraRaSEbDRcyw_-vdDUZxpLUTmWj2V62M',
                'status' => 'Menunggu Verifikasi',
            ]);

            // Current unpaid bill for Dimas (for testing Midtrans Snap immediately!)
            Transaction::create([
                'invoice_number' => 'INV-'.now()->format('Ym').'-DRF',
                'order_id' => 'NGK-SEED-DUE-A02',
                'user_id' => (string) $dimas->_id,
                'user_name' => $dimas->name,
                'room_id' => (string) $roomsByCode['A02']->_id,
                'room_code' => 'A02',
                'room_title' => $roomsByCode['A02']->title,
                'description' => 'Tagihan Sewa '.now()->translatedFormat('F Y'),
                'period_months' => 1,
                'gross_amount' => 2100000,
                'discount_rate' => 0,
                'discount_amount' => 0,
                'amount' => 2100000,
                'start_date' => now()->startOfMonth(),
                'end_date' => now()->endOfMonth(),
                'payment_method' => 'midtrans',
                'payment_channel' => 'Midtrans Snap',
                'status' => 'Belum Bayar',
            ]);
        }

        // 5. Seed Maintenance Reports
        if (MaintenanceReport::count() === 0) {
            MaintenanceReport::create([
                'ticket_code' => '#TK-882',
                'user_id' => (string) $dimas->_id,
                'reporter_name' => $dimas->name,
                'reporter_phone' => $dimas->phone,
                'room_id' => (string) $roomsByCode['A02']->_id,
                'room_code' => 'A02',
                'location_label' => 'Unit A02 (Lantai 1)',
                'is_inventory' => false,
                'category' => 'ac',
                'urgency' => 'sedang',
                'visit_schedule' => 'pagi',
                'title' => 'AC Bocor & Kurang Dingin',
                'description' => 'AC menetes deras dari indoor unit sejak tadi malam dan udara hanya berhembus kipas biasa.',
                'photo_url' => 'https://lh3.googleusercontent.com/aida-public/AB6AXuBcPUxEUr941c7M2gvKp_Jgm_ZodNMWkWte81AcEqhOhduR_7InWYQhonRvuhBQLTobOfBP5ekhOGHtkQFwhlXu-OHdySYSov0WDuVfJsqDxCE6-Uw4KzDlWzqstZKY9kNJggWGoFE-LZfGGbO90WP-HBwVX3AJ8vBp6J3MbdLNwrHuHCfz2Bb1JBhfLjNqFjws31BTv24yjqCVbtP2LnFv9ye9Ni3YcKQu9y2-eos',
                'photo_urls' => ['https://lh3.googleusercontent.com/aida-public/AB6AXuBcPUxEUr941c7M2gvKp_Jgm_ZodNMWkWte81AcEqhOhduR_7InWYQhonRvuhBQLTobOfBP5ekhOGHtkQFwhlXu-OHdySYSov0WDuVfJsqDxCE6-Uw4KzDlWzqstZKY9kNJggWGoFE-LZfGGbO90WP-HBwVX3AJ8vBp6J3MbdLNwrHuHCfz2Bb1JBhfLjNqFjws31BTv24yjqCVbtP2LnFv9ye9Ni3YcKQu9y2-eos'],
                'status' => 'Sedang Dikerjakan',
                'admin_status' => 'Dalam Pengerjaan',
                'technician_id' => (string) $techs[0]->_id,
                'technician_snapshot' => $techs[0]->toApiArray(),
                'technician_notes' => 'Pengecekan saluran pembuangan AC & tambah freon.',
                'cost' => 150000,
            ]);

            MaintenanceReport::create([
                'ticket_code' => '#TK-883',
                'user_id' => (string) $nabila->_id,
                'reporter_name' => $nabila->name,
                'reporter_phone' => $nabila->phone,
                'room_id' => (string) $roomsByCode['B04']->_id,
                'room_code' => 'B04',
                'location_label' => 'Unit B04 (Lantai 2)',
                'is_inventory' => false,
                'category' => 'sanitasi',
                'urgency' => 'mendesak',
                'visit_schedule' => 'siang',
                'title' => 'Kran Wastafel Patah',
                'description' => 'Tuas kran putar patah di drat leher, air sementara dimatikan dari stop kran bawah.',
                'status' => 'Terkirim',
                'admin_status' => 'Belum Ditugaskan',
                'technician_notes' => '',
                'cost' => 0,
            ]);

            MaintenanceReport::create([
                'ticket_code' => '#TK-880',
                'user_id' => (string) $dimas->_id,
                'reporter_name' => 'Area Dapur Bersama',
                'reporter_phone' => 'Tiket Inventaris',
                'room_id' => null,
                'room_code' => '',
                'location_label' => 'Fasilitas Komunal Lt. 1',
                'is_inventory' => true,
                'category' => 'listrik',
                'urgency' => 'rendah',
                'visit_schedule' => 'pagi',
                'title' => 'Penggantian Lampu Downlight',
                'description' => 'Lampu downlight area dapur bersama berkedip dan perlu diganti baru.',
                'status' => 'Selesai',
                'admin_status' => 'Selesai',
                'technician_id' => (string) $techs[1]->_id,
                'technician_snapshot' => $techs[1]->toApiArray(),
                'technician_notes' => 'Lampu LED downlight 12W sudah diganti.',
                'cost' => 85000,
                'rating' => 5,
                'resolved_at' => now()->subDays(10),
            ]);
        }

        // 6. Seed Notifications
        if (SystemNotification::count() === 0) {
            SystemNotification::create([
                'user_id' => null,
                'target_role' => 'admin',
                'type' => 'payment',
                'title' => '1 Bukti Transfer Menunggu Verifikasi',
                'message' => 'Siti Lestari (Unit B02) mengirim bukti transfer Rp 2.100.000.',
                'is_read' => false,
            ]);
            SystemNotification::create([
                'user_id' => null,
                'target_role' => 'admin',
                'type' => 'maintenance',
                'title' => 'Tiket #TK-883 Belum Ditugaskan',
                'message' => 'Kran Wastafel Patah di Unit B04 menunggu penugasan teknisi.',
                'is_read' => false,
            ]);
            SystemNotification::create([
                'user_id' => (string) $dimas->_id,
                'target_role' => 'tenant',
                'type' => 'maintenance',
                'title' => 'Teknisi Ditugaskan (#TK-882)',
                'message' => 'Pak Joko sedang menangani keluhan AC Bocor di Unit A02.',
                'is_read' => false,
            ]);
        }

        $this->info('Seeding complete!');
        $this->table(
            ['Role', 'Email', 'Password'],
            [
                ['Admin', 'admin@ngekostin.id', 'admin12345'],
                ['Penghuni', 'dimas.setiawan@techcorp.co.id', 'penghuni123'],
            ]
        );

        return self::SUCCESS;
    }
}
