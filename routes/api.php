<?php

use App\Http\Controllers\Api\V1\AdminDashboardController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\MaintenanceController;
use App\Http\Controllers\Api\V1\MidtransController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\RoomController;
use App\Http\Controllers\Api\V1\SurveyController;
use App\Http\Controllers\Api\V1\TransactionController;
use App\Http\Controllers\Api\V1\UserController;
use Illuminate\Support\Facades\Route;

// =========================================================================
// Grup Route API v1
// =========================================================================
Route::prefix('v1')->group(function () {
    // Endpoint pemeriksaan status (health check) layanan API dan koneksi database
    Route::get('health', fn () => response()->json([
        'success' => true,
        'service' => 'NgeKost-In API v1',
        'database' => config('database.connections.mongodb.database'),
        'timestamp' => now()->toISOString(),
    ]));

    // =========================================================================
    // ROUTE PUBLIK (Dapat diakses tanpa login / Guest)
    // =========================================================================
    // Autentikasi pengguna (registrasi & login)
    Route::post('auth/register', [AuthController::class, 'register']);
    Route::post('auth/login', [AuthController::class, 'login']);

    // Katalog dan detail kamar kost
    Route::get('rooms', [RoomController::class, 'index']);
    Route::get('rooms/{id}', [RoomController::class, 'show']);

    // Pengajuan jadwal survei lokasi kamar
    Route::post('surveys', [SurveyController::class, 'store']);

    // Webhook Callback Midtrans (Publik — divalidasi dengan signature_key SHA-512)
    Route::post('payments/midtrans/webhook', [MidtransController::class, 'webhook']);

    // =========================================================================
    // ROUTE TERAUTENTIKASI (Khusus Penghuni / Tenant & Admin dengan JWT)
    // =========================================================================
    Route::middleware(['jwt.auth'])->group(function () {
        // Data sesi pengguna yang sedang login & logout
        Route::get('auth/me', [AuthController::class, 'me']);
        Route::post('auth/logout', [AuthController::class, 'logout']);

        // Profil pengguna & unggah foto KTP
        Route::get('users/profile', [UserController::class, 'profile']);
        Route::match(['put', 'post'], 'users/profile', [UserController::class, 'updateProfile']);

        // Manajemen transaksi, pemesanan, bukti bayar, dan pembatalan
        Route::get('transactions', [TransactionController::class, 'index']);
        Route::get('transactions/{id}', [TransactionController::class, 'show']);
        Route::post('transactions', [TransactionController::class, 'store']);
        Route::post('transactions/{id}/proof', [TransactionController::class, 'uploadProof']);
        Route::delete('transactions/{id}/cancel', [TransactionController::class, 'cancel']);

        // Pembuatan Snap Token Midtrans & pengecekan status pembayaran
        Route::post('payments/midtrans/snap', [MidtransController::class, 'createSnap']);
        Route::get('payments/midtrans/status/{orderId}', [MidtransController::class, 'checkStatus']);

        // Laporan kerusakan / pemeliharaan fasilitas kamar
        Route::get('maintenance', [MaintenanceController::class, 'index']);
        Route::post('maintenance', [MaintenanceController::class, 'store']);

        // Notifikasi sistem pengguna
        Route::get('notifications', [NotificationController::class, 'index']);
        Route::put('notifications/read-all', [NotificationController::class, 'markAllRead']);
        Route::put('notifications/{id}/read', [NotificationController::class, 'markRead']);

        // =====================================================================
        // ROUTE KHUSUS ADMIN / PEMILIK KOST (Dilindungi RBAC role:admin)
        // =====================================================================
        Route::prefix('admin')->middleware(['role:admin'])->group(function () {
            // Ringkasan statistik dashboard admin
            Route::get('dashboard', [AdminDashboardController::class, 'dashboard']);

            // Manajemen data penghuni & verifikasi KTP
            Route::get('users', [UserController::class, 'adminIndex']);
            Route::put('users/{id}/verify-ktp', [UserController::class, 'verifyKtp']);

            // Operasi CRUD kamar kost
            Route::post('rooms', [RoomController::class, 'store']);
            Route::put('rooms/{id}', [RoomController::class, 'update']);
            Route::delete('rooms/{id}', [RoomController::class, 'destroy']);

            // Verifikasi transaksi, rekap keuangan, dan ekspor laporan
            Route::put('transactions/{id}', [TransactionController::class, 'adminVerify']);
            Route::get('finance/recap', [AdminDashboardController::class, 'financeRecap']);
            Route::get('finance/export', [AdminDashboardController::class, 'exportFinance']);

            // Penanganan laporan kerusakan & manajemen data teknisi
            Route::put('maintenance/{id}', [MaintenanceController::class, 'adminUpdate']);
            Route::get('technicians', [MaintenanceController::class, 'technicians']);
            Route::post('technicians', [MaintenanceController::class, 'storeTechnician']);

            // Daftar permintaan survei lokasi & waiting list
            Route::get('surveys', [SurveyController::class, 'adminIndex']);
        });
    });
});
