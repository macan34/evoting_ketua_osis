<?php
require_once __DIR__ . '/db.php';

/** Cek pemilih (token atau RFID). */
function find_voter(PDO $pdo): void
{
    $token   = trim($_GET['token'] ?? '');
    $rfidUid = trim($_GET['rfid_uid'] ?? '');

    if ($token === '' && $rfidUid === '') {
        fail('Token atau UID RFID wajib diisi.');
    }

    if ($rfidUid !== '') {
        $stmt = $pdo->prepare('SELECT id, nama, kelas, token, rfid_uid, status_memilih FROM voters WHERE rfid_uid = ?');
        $stmt->execute([$rfidUid]);
    } else {
        $stmt = $pdo->prepare('SELECT id, nama, kelas, token, rfid_uid, status_memilih FROM voters WHERE token = ?');
        $stmt->execute([$token]);
    }
    $voter = $stmt->fetch();

    if (!$voter) {
        fail($rfidUid !== '' ? 'UID RFID tidak terdaftar.' : 'Token tidak terdaftar.', 404);
    }

    $settings = $pdo->query('SELECT status_pemilihan FROM settings WHERE id = 1')->fetch();
    if (!$settings) {
        fail('Pengaturan pemilihan belum tersedia.', 500);
    }

    if ($settings['status_pemilihan'] === 'dibuka' && (int) $voter['status_memilih'] === 1) {
        fail('Anda sudah menggunakan hak pilih.', 403);
    }
    if (!in_array($settings['status_pemilihan'], ['dibuka', 'ditutup'], true)) {
        fail('Status pemilihan tidak valid.', 500);
    }

    json_response([
        'success' => true,
        'voter' => $voter,
        'status_pemilihan' => $settings['status_pemilihan'],
    ]);
}

/** Simpan suara (transaksi + FOR UPDATE + UNIQUE anti double voting). */
function submit_vote(PDO $pdo): void
{
    $in = body();
    $voterId     = (int) ($in['voter_id'] ?? 0);
    $candidateId = (int) ($in['candidate_id'] ?? 0);

    if ($voterId <= 0 || $candidateId <= 0) {
        fail('Data vote tidak lengkap.');
    }

    try {
        $pdo->beginTransaction();

        // 1. Pemilihan harus dibuka.
        $settings = $pdo->query("SELECT status_pemilihan FROM settings WHERE id = 1 FOR UPDATE")->fetch();
        if (!$settings || $settings['status_pemilihan'] !== 'dibuka') {
            $pdo->rollBack();
            fail('Pemilihan sedang ditutup. Silakan hubungi panitia.', 403);
        }

        // 2. Kunci baris pemilih & cek status.
        $stmt = $pdo->prepare('SELECT status_memilih FROM voters WHERE id = ? FOR UPDATE');
        $stmt->execute([$voterId]);
        $voter = $stmt->fetch();
        if (!$voter) {
            $pdo->rollBack();
            fail('Pemilih tidak ditemukan.', 404);
        }
        if ((int) $voter['status_memilih'] === 1) {
            $pdo->rollBack();
            fail('Anda sudah menggunakan hak pilih.', 409);
        }
        $dup = $pdo->prepare('SELECT id FROM votes WHERE voter_id = ?');
        $dup->execute([$voterId]);
        if ($dup->fetch()) {
            $pdo->rollBack();
            fail('Anda sudah menggunakan hak pilih.', 409);
        }

        // 3. Insert vote (UNIQUE voter_id menolak duplikat: SQLSTATE 23000).
        try {
            $pdo->prepare('INSERT INTO votes (voter_id, candidate_id) VALUES (?, ?)')
                ->execute([$voterId, $candidateId]);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') { // ER_DUP_ENTRY
                $pdo->rollBack();
                fail('Anda sudah menggunakan hak pilih.', 409);
            }
            throw $e;
        }

        // 4. Tandai pemilih.
        $pdo->prepare('UPDATE voters SET status_memilih = 1 WHERE id = ?')->execute([$voterId]);

        // 5. Commit.
        $pdo->commit();
        json_response(['success' => true, 'message' => 'Suara berhasil disimpan. Terima kasih!']);
    } catch (PDOException $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        if ($e->getCode() === '23000') {
            fail('Anda sudah menggunakan hak pilih.', 409);
        }
        fail('Terjadi kesalahan server: ' . $e->getMessage(), 500);
    }
}

$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'GET') {
    find_voter($pdo);
} elseif ($method === 'POST') {
    submit_vote($pdo);
} else {
    fail('Metode tidak didukung.', 405);
}
