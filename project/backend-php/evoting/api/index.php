<?php
require_once __DIR__ . '/db.php';

/** Login admin. */
function login(PDO $pdo): void
{
    $in = body();
    $username = trim((string) ($in['username'] ?? ''));
    $password = (string) ($in['password'] ?? '');

    if ($username === '' || $password === '') {
        fail('Username dan password wajib diisi.', 400);
    }

    $stmt = $pdo->prepare('SELECT id, username, password FROM admins WHERE username = ? LIMIT 1');
    $stmt->execute([$username]);
    $admin = $stmt->fetch();

    if (!$admin || !password_verify($password, (string) $admin['password'])) {
        fail('Username atau password salah.', 401);
    }

    json_response([
        'success' => true,
        'admin' => [
            'id' => (int) $admin['id'],
            'username' => (string) $admin['username'],
        ],
    ]);
}

/** CRUD kandidat. */
function candidates(PDO $pdo): void
{
    $method = $_SERVER['REQUEST_METHOD'];

    if ($method === 'GET') {
        $rows = $pdo->query('SELECT * FROM candidates ORDER BY nomor_urut ASC')->fetchAll();
        json_response(['success' => true, 'candidates' => $rows]);
    }

    if ($method === 'POST') {
        $in = body();
        $nomorUrut = (int) ($in['nomor_urut'] ?? 0);
        $nama = trim((string) ($in['nama'] ?? ''));
        $wakilNama = trim((string) ($in['wakil_nama'] ?? ''));
        $wakilKelas = trim((string) ($in['wakil_kelas'] ?? ''));
        $kelas = trim((string) ($in['kelas'] ?? ''));
        $foto = trim((string) ($in['foto'] ?? ''));
        $wakilFoto = trim((string) ($in['wakil_foto'] ?? ''));
        $fotoPasangan = trim((string) ($in['foto_pasangan'] ?? ''));
        $posterUrl = trim((string) ($in['poster_url'] ?? ''));
        $slogan = trim((string) ($in['slogan'] ?? ''));
        $audioUrl = trim((string) ($in['audio_url'] ?? ''));
        $visi = trim((string) ($in['visi'] ?? ''));
        $misi = trim((string) ($in['misi'] ?? ''));

        if ($nomorUrut <= 0 || $nama === '' || $kelas === '' || $visi === '' || $misi === '') {
            fail('Nomor urut, nama, kelas, visi, dan misi wajib diisi.', 400);
        }

        try {
            $stmt = $pdo->prepare(
                'INSERT INTO candidates (nomor_urut, nama, wakil_nama, wakil_kelas, kelas, foto, wakil_foto, foto_pasangan, poster_url, slogan, audio_url, visi, misi)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([
                $nomorUrut, $nama, $wakilNama !== '' ? $wakilNama : null,
                $wakilKelas !== '' ? $wakilKelas : null, $kelas, $foto !== '' ? $foto : null,
                $wakilFoto !== '' ? $wakilFoto : null, $fotoPasangan !== '' ? $fotoPasangan : null,
                $posterUrl !== '' ? $posterUrl : null,
                $slogan !== '' ? $slogan : null, $audioUrl !== '' ? $audioUrl : null, $visi, $misi,
            ]);
            json_response([
                'success' => true,
                'id' => (int) $pdo->lastInsertId(),
                'message' => 'Kandidat ditambahkan.',
            ]);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                fail('Nomor urut atau data kandidat sudah terdaftar.', 409);
            }
            fail('Gagal menambahkan kandidat.', 500);
        }
    }

    if ($method === 'PUT') {
        $in = body();
        $id = (int) ($in['id'] ?? 0);
        $nomorUrut = (int) ($in['nomor_urut'] ?? 0);
        $nama = trim((string) ($in['nama'] ?? ''));
        $wakilNama = trim((string) ($in['wakil_nama'] ?? ''));
        $wakilKelas = trim((string) ($in['wakil_kelas'] ?? ''));
        $kelas = trim((string) ($in['kelas'] ?? ''));
        $foto = trim((string) ($in['foto'] ?? ''));
        $wakilFoto = trim((string) ($in['wakil_foto'] ?? ''));
        $fotoPasangan = trim((string) ($in['foto_pasangan'] ?? ''));
        $posterUrl = trim((string) ($in['poster_url'] ?? ''));
        $slogan = trim((string) ($in['slogan'] ?? ''));
        $audioUrl = trim((string) ($in['audio_url'] ?? ''));
        $visi = trim((string) ($in['visi'] ?? ''));
        $misi = trim((string) ($in['misi'] ?? ''));

        if ($id <= 0) {
            fail('ID kandidat tidak valid.', 400);
        }
        if ($nomorUrut <= 0 || $nama === '' || $kelas === '' || $visi === '' || $misi === '') {
            fail('Nomor urut, nama, kelas, visi, dan misi wajib diisi.', 400);
        }

        try {
            $stmt = $pdo->prepare(
                'UPDATE candidates
                 SET nomor_urut = ?, nama = ?, wakil_nama = ?, wakil_kelas = ?, kelas = ?, foto = ?, wakil_foto = ?, foto_pasangan = ?, poster_url = ?, slogan = ?, audio_url = ?, visi = ?, misi = ?
                 WHERE id = ?'
            );
            $stmt->execute([
                $nomorUrut, $nama, $wakilNama !== '' ? $wakilNama : null,
                $wakilKelas !== '' ? $wakilKelas : null, $kelas, $foto !== '' ? $foto : null,
                $wakilFoto !== '' ? $wakilFoto : null, $fotoPasangan !== '' ? $fotoPasangan : null,
                $posterUrl !== '' ? $posterUrl : null,
                $slogan !== '' ? $slogan : null, $audioUrl !== '' ? $audioUrl : null, $visi, $misi, $id,
            ]);

            if ($stmt->rowCount() === 0) {
                $check = $pdo->prepare('SELECT id FROM candidates WHERE id = ?');
                $check->execute([$id]);
                if (!$check->fetch()) {
                    fail('Kandidat tidak ditemukan.', 404);
                }
            }

            json_response(['success' => true, 'message' => 'Kandidat diperbarui.']);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                fail('Nomor urut sudah dipakai kandidat lain.', 409);
            }
            fail('Gagal memperbarui kandidat.', 500);
        }
    }

    if ($method === 'DELETE') {
        $id = (int) ($_GET['id'] ?? 0);
        if ($id <= 0) {
            fail('ID kandidat tidak valid.', 400);
        }

        $votes = $pdo->prepare('SELECT COUNT(*) AS c FROM votes WHERE candidate_id = ?');
        $votes->execute([$id]);
        if ((int) $votes->fetch()['c'] > 0) {
            fail('Kandidat sudah memiliki suara dan tidak dapat dihapus.', 409);
        }

        $stmt = $pdo->prepare('DELETE FROM candidates WHERE id = ?');
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) {
            fail('Kandidat tidak ditemukan.', 404);
        }

        json_response(['success' => true, 'message' => 'Kandidat dihapus.']);
    }

    fail('Metode tidak didukung.', 405);
}

/** CRUD pemilih (token + RFID). */
function voters(PDO $pdo): void
{
    $method = $_SERVER['REQUEST_METHOD'];

    if ($method === 'GET') {
        $rows = $pdo->query('SELECT * FROM voters ORDER BY id ASC')->fetchAll();
        json_response(['success' => true, 'voters' => $rows]);
    }

    if ($method === 'POST') {
        $in = body();
        $nama = trim((string) ($in['nama'] ?? ''));
        $kelas = trim((string) ($in['kelas'] ?? ''));
        $rfid = trim((string) ($in['rfid_uid'] ?? ''));
        $token = trim((string) ($in['token'] ?? '')) ?: generate_token();

        if ($nama === '' || $kelas === '') {
            fail('Nama dan kelas pemilih wajib diisi.', 400);
        }

        try {
            $stmt = $pdo->prepare('INSERT INTO voters (nama, kelas, token, rfid_uid) VALUES (?, ?, ?, ?)');
            $stmt->execute([$nama, $kelas, $token, $rfid !== '' ? $rfid : null]);
            json_response([
                'success' => true,
                'id' => (int) $pdo->lastInsertId(),
                'token' => $token,
                'message' => 'Pemilih ditambahkan.',
            ]);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                fail('Token atau UID RFID sudah dipakai pemilih lain.', 409);
            }
            fail('Gagal menyimpan pemilih.', 500);
        }
    }

    if ($method === 'PUT') {
        $in = body();
        $id = (int) ($in['id'] ?? 0);
        $nama = trim((string) ($in['nama'] ?? ''));
        $kelas = trim((string) ($in['kelas'] ?? ''));
        $rfid = trim((string) ($in['rfid_uid'] ?? ''));
        $token = trim((string) ($in['token'] ?? '')) ?: generate_token();

        if ($id <= 0) {
            fail('ID pemilih tidak valid.', 400);
        }
        if ($nama === '' || $kelas === '') {
            fail('Nama dan kelas pemilih wajib diisi.', 400);
        }

        try {
            $stmt = $pdo->prepare('UPDATE voters SET nama = ?, kelas = ?, token = ?, rfid_uid = ? WHERE id = ?');
            $stmt->execute([$nama, $kelas, $token, $rfid !== '' ? $rfid : null, $id]);

            if ($stmt->rowCount() === 0) {
                $check = $pdo->prepare('SELECT id FROM voters WHERE id = ?');
                $check->execute([$id]);
                if (!$check->fetch()) {
                    fail('Pemilih tidak ditemukan.', 404);
                }
            }

            json_response(['success' => true, 'message' => 'Pemilih diperbarui.']);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                fail('Token atau UID RFID sudah dipakai pemilih lain.', 409);
            }
            fail('Gagal memperbarui pemilih.', 500);
        }
    }

    if ($method === 'DELETE') {
        $id = (int) ($_GET['id'] ?? 0);
        if ($id <= 0) {
            fail('ID pemilih tidak valid.', 400);
        }

        try {
            $pdo->beginTransaction();
            $pdo->prepare('DELETE FROM votes WHERE voter_id = ?')->execute([$id]);
            $stmt = $pdo->prepare('DELETE FROM voters WHERE id = ?');
            $stmt->execute([$id]);

            if ($stmt->rowCount() === 0) {
                $pdo->rollBack();
                fail('Pemilih tidak ditemukan.', 404);
            }

            $pdo->commit();
            json_response(['success' => true, 'message' => 'Pemilih dihapus.']);
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            fail('Gagal menghapus pemilih.', 500);
        }
    }

    fail('Metode tidak didukung.', 405);
}

function generate_token(): string
{
    $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    $token = 'EVT-';
    for ($i = 0; $i < 8; $i++) {
        $token .= $alphabet[random_int(0, strlen($alphabet) - 1)];
    }
    return $token;
}

/** Upload audio kampanye kandidat. */
function candidate_audio(): void
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        fail('Metode tidak didukung.', 405);
    }

    $file = $_FILES['audio'] ?? null;
    if (!$file || !is_array($file) || !isset($file['error'], $file['tmp_name'], $file['size'])) {
        fail('Pilih file audio yang valid untuk diunggah.', 400);
    }
    if ($file['error'] === UPLOAD_ERR_INI_SIZE || $file['error'] === UPLOAD_ERR_FORM_SIZE) {
        fail('Ukuran audio melebihi batas unggahan server.', 413);
    }
    if ($file['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name'])) {
        fail('Pilih file audio yang valid untuk diunggah.', 400);
    }
    if ((int) $file['size'] <= 0 || (int) $file['size'] > 8 * 1024 * 1024) {
        fail('Ukuran audio harus maksimal 8 MB.', 400);
    }

    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $extensions = [
        'audio/mpeg' => 'mp3',
        'audio/mp3' => 'mp3',
        'audio/wav' => 'wav',
        'audio/x-wav' => 'wav',
        'audio/ogg' => 'ogg',
        'audio/webm' => 'webm',
        'audio/mp4' => 'm4a',
        'audio/aac' => 'aac',
    ];
    if (!isset($extensions[$mime])) {
        fail('Format audio tidak didukung. Gunakan MP3, WAV, OGG, WEBM, M4A, atau AAC.', 415);
    }

    $directory = dirname(__DIR__) . '/uploads/audio';
    if (!is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) {
        fail('Folder penyimpanan audio tidak dapat dibuat.', 500);
    }

    $filename = bin2hex(random_bytes(16)) . '.' . $extensions[$mime];
    if (!move_uploaded_file($file['tmp_name'], $directory . '/' . $filename)) {
        fail('Audio gagal disimpan di server.', 500);
    }

    $basePath = rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'])), '/\\');
    json_response([
        'success' => true,
        'audio_url' => $basePath . '/uploads/audio/' . $filename,
        'message' => 'Audio berhasil diunggah.',
    ]);
}

/** Upload foto ketua/wakil/pasangan kandidat. */
function candidate_photo(): void
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        fail('Metode tidak didukung.', 405);
    }

    $file = $_FILES['image'] ?? null;
    if (!$file || !is_array($file) || !isset($file['error'], $file['tmp_name'], $file['size'])) {
        fail('Pilih file foto yang valid untuk diunggah.', 400);
    }
    if ($file['error'] === UPLOAD_ERR_INI_SIZE || $file['error'] === UPLOAD_ERR_FORM_SIZE) {
        fail('Ukuran foto melebihi batas unggahan server.', 413);
    }
    if ($file['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name'])) {
        fail('Pilih file foto yang valid untuk diunggah.', 400);
    }
    if ((int) $file['size'] <= 0 || (int) $file['size'] > 5 * 1024 * 1024) {
        fail('Ukuran foto harus maksimal 5 MB.', 400);
    }

    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $extensions = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];
    if (!isset($extensions[$mime])) {
        fail('Format foto tidak didukung. Gunakan JPG, PNG, atau WEBP.', 415);
    }

    $directory = dirname(__DIR__) . '/uploads/photos';
    if (!is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) {
        fail('Folder penyimpanan foto tidak dapat dibuat.', 500);
    }

    $filename = bin2hex(random_bytes(16)) . '.' . $extensions[$mime];
    if (!move_uploaded_file($file['tmp_name'], $directory . '/' . $filename)) {
        fail('Foto gagal disimpan di server.', 500);
    }

    $basePath = rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'])), '/\\');
    json_response([
        'success' => true,
        'image_url' => $basePath . '/uploads/photos/' . $filename,
        'message' => 'Foto berhasil diunggah.',
    ]);
}

/** Status & update setting buka/tutup. */
function settings(PDO $pdo): void
{
    $method = $_SERVER['REQUEST_METHOD'];

    if ($method === 'GET') {
        $row = $pdo->query('SELECT * FROM settings WHERE id = 1')->fetch();
        json_response(['success' => true, 'settings' => $row]);
    }

    if ($method === 'PUT') {
        $in = body();
        $updated = false;

        if (array_key_exists('status_pemilihan', $in)) {
            $status = (string) $in['status_pemilihan'];
            if (!in_array($status, ['dibuka', 'ditutup'], true)) {
                fail('Status pemilihan tidak valid.', 400);
            }
            $stmt = $pdo->prepare('UPDATE settings SET status_pemilihan = ? WHERE id = 1');
            $stmt->execute([$status]);
            $updated = true;
        }

        if (array_key_exists('hasil_publikasi', $in)) {
            $publicationMode = (string) $in['hasil_publikasi'];
            if (!in_array($publicationMode, ['langsung', 'setelah_ditutup'], true)) {
                fail('Mode publikasi hasil tidak valid.', 400);
            }
            $stmt = $pdo->prepare('UPDATE settings SET hasil_publikasi = ? WHERE id = 1');
            $stmt->execute([$publicationMode]);
            $updated = true;
        }

        if (!$updated) {
            fail('Pengaturan tidak valid.', 400);
        }

        json_response(['success' => true, 'message' => 'Pengaturan berhasil diperbarui.']);
    }

    fail('Metode tidak didukung.', 405);
}

/** Dashboard: statistik partisipasi. */
function dashboard(PDO $pdo): void
{
    $totalVoters = (int) $pdo->query('SELECT COUNT(*) AS c FROM voters')->fetch()['c'];
    $totalVoted = (int) $pdo->query('SELECT COUNT(*) AS c FROM voters WHERE status_memilih = 1')->fetch()['c'];
    $totalNotVoted = (int) $pdo->query('SELECT COUNT(*) AS c FROM voters WHERE status_memilih = 0')->fetch()['c'];
    $totalVotes = (int) $pdo->query('SELECT COUNT(*) AS c FROM votes')->fetch()['c'];
    $results = $pdo->query(
        'SELECT c.id, c.nomor_urut, c.nama, c.wakil_nama, c.foto,
                COALESCE(COUNT(v.id), 0) AS jumlah_suara
         FROM candidates c
         LEFT JOIN votes v ON v.candidate_id = c.id
         GROUP BY c.id, c.nomor_urut, c.nama, c.wakil_nama, c.foto
         ORDER BY c.nomor_urut ASC'
    )->fetchAll();

    json_response([
        'success' => true,
        'dashboard' => [
            'total_pemilih' => $totalVoters,
            'sudah_memilih' => $totalVoted,
            'belum_memilih' => $totalNotVoted,
            'total_suara' => $totalVotes,
            'persentase' => $totalVoters > 0 ? round($totalVoted / $totalVoters * 100, 1) : 0.0,
            'hasil_kandidat' => $results,
        ],
    ]);
}

/** Hitung suara per kandidat dan kandidat dengan suara tertinggi. */
function election_results(PDO $pdo): array
{
    $rows = $pdo->query(
        'SELECT c.id, c.nomor_urut, c.nama, c.wakil_nama, c.wakil_kelas, c.kelas, c.foto, c.wakil_foto, c.foto_pasangan, c.poster_url,
                c.slogan, c.audio_url, c.visi, c.misi,
                COALESCE((SELECT COUNT(*) FROM votes v WHERE v.candidate_id = c.id), 0) AS jumlah_suara
         FROM candidates c ORDER BY c.nomor_urut ASC'
    )->fetchAll();

    $total = array_sum(array_map(fn($r) => (int) $r['jumlah_suara'], $rows));
    foreach ($rows as &$r) {
        $r['persentase'] = $total > 0 ? round(((int) $r['jumlah_suara']) / $total * 100, 1) : 0.0;
    }
    unset($r);

    $winners = [];
    if ($total > 0) {
        $max = max(array_map(fn($r) => (int) $r['jumlah_suara'], $rows));
        $winners = array_values(array_filter($rows, fn($r) => (int) $r['jumlah_suara'] === $max));
    }

    return [
        'results' => $rows,
        'total_suara' => $total,
        'pemenang' => $winners,
    ];
}

/** Quick count admin: hanya dapat diakses setelah pemilihan ditutup. */
function quickcount(PDO $pdo): void
{
    $settings = $pdo->query('SELECT status_pemilihan FROM settings WHERE id = 1')->fetch();
    if (!$settings || $settings['status_pemilihan'] !== 'ditutup') {
        fail('Quick count hanya dapat diakses setelah pemilihan ditutup.', 403);
    }

    $results = election_results($pdo);
    json_response([
        'success' => true,
        'results' => $results['results'],
        'total_suara' => $results['total_suara'],
        'pemenang' => $results['pemenang'],
    ]);
}

/** Hasil publik: tampil langsung atau setelah pemilihan ditutup sesuai pengaturan. */
function published_results(PDO $pdo): void
{
    $settings = $pdo->query('SELECT status_pemilihan, hasil_publikasi FROM settings WHERE id = 1')->fetch();
    if (!$settings) {
        fail('Pengaturan pemilihan belum tersedia.', 500);
    }

    $isPublished = $settings['hasil_publikasi'] === 'langsung'
        || $settings['status_pemilihan'] === 'ditutup';
    if (!$isPublished) {
        json_response([
            'success' => true,
            'published' => false,
            'status_pemilihan' => $settings['status_pemilihan'],
            'winners' => [],
        ]);
    }

    $results = election_results($pdo);
    $winners = array_map(static fn($winner) => [
        'id' => (int) $winner['id'],
        'nomor_urut' => (int) $winner['nomor_urut'],
        'nama' => $winner['nama'],
        'wakil_nama' => $winner['wakil_nama'],
        'kelas' => $winner['kelas'],
        'foto' => $winner['foto'],
        'foto_pasangan' => $winner['foto_pasangan'],
        'poster_url' => $winner['poster_url'],
    ], $results['pemenang']);

    json_response([
        'success' => true,
        'published' => true,
        'status_pemilihan' => $settings['status_pemilihan'],
        'winners' => $winners,
    ]);
}

$endpoint = $_GET['endpoint'] ?? '';
switch ($endpoint) {
    case 'login':
        login($pdo);
        break;
    case 'candidates':
        candidates($pdo);
        break;
    case 'candidate-audio':
        candidate_audio();
        break;
    case 'candidate-photo':
        candidate_photo();
        break;
    case 'voters':
        voters($pdo);
        break;
    case 'settings':
        settings($pdo);
        break;
    case 'dashboard':
        dashboard($pdo);
        break;
    case 'quickcount':
        quickcount($pdo);
        break;
    case 'published-results':
        published_results($pdo);
        break;
    default:
        fail('Endpoint tidak ditemukan.', 404);
}