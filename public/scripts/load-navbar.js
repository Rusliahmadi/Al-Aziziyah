function getBasePath() {
  const currentPath = window.location.pathname;
  const index = currentPath.indexOf('/pages');

  if (index === -1) return './';

  const afterPages = currentPath.slice(index + '/pages'.length);
  const depth = afterPages.split('/').length - 1;

  return '../'.repeat(depth);
}

function loadNavbar() {
  const basePath = getBasePath();
  const navbarPath = basePath + '/partials/navbar.html';

  fetch(navbarPath)
    .then(res => {
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      return res.text();
    })
    .then(html => {
      const navbarContainer = document.getElementById('navbar');
      if (!navbarContainer) throw new Error('Element #navbar tidak ditemukan');

      navbarContainer.innerHTML = html;

      const links = {
        'link-beranda': basePath + 'pages/index.html',
        'link-data-santri': basePath + 'pages/santri/santri.html',
        'link-santri-nonaktif': basePath + 'pages/santri/santri-nonaktif.html',
        'link-data-guru': basePath + 'pages/guru/data-guru.html',
        'link-daftar-kelas': basePath + 'pages/kelas/daftar-kelas.html',
        'link-data-kelas': basePath + 'pages/kelas/data-kelas.html',
        'link-daftar-materi': basePath + 'pages/materi/daftar-materi.html',
        'link-target': basePath + 'pages/materi/target.html',
        'link-jadwal': basePath + 'pages/kbm/jadwal.html',
        'link-absen-kelas': basePath + 'pages/kbm/absen-kelas.html',
        'link-jurnal-kelas': basePath + 'pages/kbm/jurnal-kelas.html',
        'link-rekap-absen': basePath + 'pages/laporan/rekap-absen.html',
        'link-rekap-jurnal': basePath + 'pages/laporan/rekap-jurnal.html',
        'link-kelompok': basePath + 'pages/kelompok/kelompok.html',
        'link-absen-kelompok': basePath + 'pages/kelompok/absen.html',
        'link-anggota': basePath + 'pages/kelompok/anggota.html',
        'link-kegiatan': basePath + 'pages/kelompok/kegiatan.html',
        'link-login': basePath + 'pages/login.html',
      };

      Object.entries(links).forEach(([id, href]) => {
        const el = document.getElementById(id);
        if (el) el.href = href;
      });

      const logoImg = navbarContainer.querySelector('.logo-img');
      if (logoImg) {
        logoImg.src = basePath + '/assets/aziziyah.png';
      }
    })
    .catch(err => {
      console.error('Gagal memuat navbar:', err);
    });
}

document.addEventListener('DOMContentLoaded', loadNavbar);
