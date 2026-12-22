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

Route::prefix('v1')->group(function () {
    // Health check
    Route::get('health', fn () => response()->json([
        'success' => true,
        'service' => 'NgeKost-In API v1',
        'database' => config('database.connections.mongodb.database'),
        'timestamp' => now()->toISOString(),
    ]));

    // =========================================================================
    // PUBLIC ROUTES (Guest)
    // =========================================================================
    Route::post('auth/register', [AuthController::class, 'register']);
    Route::post('auth/login', [AuthController::class, 'login']);

    Route::get('rooms', [RoomController::class, 'index']);
    Route::get('rooms/{id}', [RoomController::class, 'show']);

    Route::post('surveys', [SurveyController::class, 'store']);

    // Midtrans Webhook Callback (Public — validated via SHA-512 signature_key)
    Route::post('payments/midtrans/webhook', [MidtransController::class, 'webhook']);

    // =========================================================================
    // AUTHENTICATED ROUTES (Tenant & Admin)
    // =========================================================================
    Route::middleware(['jwt.auth'])->group(function () {
        Route::get('auth/me', [AuthController::class, 'me']);
        Route::post('auth/logout', [AuthController::class, 'logout']);

        // User Profile & KTP Upload
        Route::get('users/profile', [UserController::class, 'profile']);
        Route::match(['put', 'post'], 'users/profile', [UserController::class, 'updateProfile']);

        // Transactions & Payments
        Route::get('transactions', [TransactionController::class, 'index']);
        Route::get('transactions/{id}', [TransactionController::class, 'show']);
        Route::post('transactions', [TransactionController::class, 'store']);
        Route::post('transactions/{id}/proof', [TransactionController::class, 'uploadProof']);
        Route::delete('transactions/{id}/cancel', [TransactionController::class, 'cancel']);

        // Midtrans Snap Token & Status Check
        Route::post('payments/midtrans/snap', [MidtransController::class, 'createSnap']);
        Route::get('payments/midtrans/status/{orderId}', [MidtransController::class, 'checkStatus']);

        // Maintenance Reports
        Route::get('maintenance', [MaintenanceController::class, 'index']);
        Route::post('maintenance', [MaintenanceController::class, 'store']);

        // Notifications
        Route::get('notifications', [NotificationController::class, 'index']);
        Route::put('notifications/read-all', [NotificationController::class, 'markAllRead']);
        Route::put('notifications/{id}/read', [NotificationController::class, 'markRead']);

        // =====================================================================
        // ADMIN / OWNER ONLY ROUTES (RBAC Protected)
        // =====================================================================
        Route::prefix('admin')->middleware(['role:admin'])->group(function () {
            Route::get('dashboard', [AdminDashboardController::class, 'dashboard']);

            // Tenants Management
            Route::get('users', [UserController::class, 'adminIndex']);
            Route::put('users/{id}/verify-ktp', [UserController::class, 'verifyKtp']);

            // Rooms CRUD
            Route::post('rooms', [RoomController::class, 'store']);
            Route::put('rooms/{id}', [RoomController::class, 'update']);
            Route::delete('rooms/{id}', [RoomController::class, 'destroy']);

            // Transactions Verification & Finance Recap + Export
            Route::put('transactions/{id}', [TransactionController::class, 'adminVerify']);
            Route::get('finance/recap', [AdminDashboardController::class, 'financeRecap']);
            Route::get('finance/export', [AdminDashboardController::class, 'exportFinance']);

            // Maintenance Management & Technicians
            Route::put('maintenance/{id}', [MaintenanceController::class, 'adminUpdate']);
            Route::get('technicians', [MaintenanceController::class, 'technicians']);
            Route::post('technicians', [MaintenanceController::class, 'storeTechnician']);

            // Surveys & Waiting List
            Route::get('surveys', [SurveyController::class, 'adminIndex']);
        });
    });
});
