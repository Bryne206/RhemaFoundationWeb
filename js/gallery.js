// ================= LOAD GALLERY =================

async function loadGallery() {

  const { data, error } =
    await supabaseClient
      .from('gallery')
      .select('*')
      .order('created_at', { ascending: false });

  if (error) { console.error(error); return; }

  const container = document.getElementById('gallery-list');
  if (!container) return;

  if (!data || data.length === 0) {
    container.innerHTML = '<p style="color:#999;text-align:center;padding:30px;grid-column:1/-1;">No gallery images yet.</p>';
    return;
  }

  container.innerHTML = data.map(item => `
    <div class="gallery-card">
      <img
        src="${escapeHtml(item.image_url)}"
        alt="${escapeHtml(item.title)}"
        loading="lazy"
        decoding="async"
      >
      <h3>${escapeHtml(item.title)}</h3>
      <button
        data-action="delete-gallery" data-id="${item.id}"
        class="delete-btn"
      >
        🗑 Delete
      </button>
    </div>
  `).join('');
}

loadGallery();


// ================= UPLOAD IMAGE =================

const galleryForm = document.getElementById('gallery-form');

galleryForm?.addEventListener('submit', async (e) => {

  e.preventDefault();

  const title = document.getElementById('gallery-title').value;
  const rawFile = document.getElementById('gallery-image').files[0];

  if (!rawFile) return;

  const imageFile = await compressImage(rawFile);

  const btn = e.target.querySelector('button[type="submit"]');
  btn.textContent = 'Uploading...';
  btn.disabled = true;

  const fileName = `${Date.now()}-${imageFile.name}`;

  const { error: uploadError } = await supabaseClient
    .storage.from('gallery').upload(fileName, imageFile);

  if (uploadError) {
    console.error(uploadError);
    alert('Image upload failed.');
    btn.textContent = 'Upload Image';
    btn.disabled = false;
    return;
  }

  const { data: publicUrlData } = supabaseClient
    .storage.from('gallery').getPublicUrl(fileName);

  const imageUrl = publicUrlData.publicUrl;

  const { error } = await supabaseClient
    .from('gallery')
    .insert([{ title, image_url: imageUrl }]);

  btn.textContent = 'Upload Image';
  btn.disabled = false;

  if (error) {
    console.error(error);
    alert('Failed to save gallery.');
    return;
  }

  alert('Gallery image uploaded successfully.');
  galleryForm.reset();
  loadGallery();

});


// ================= DELETE GALLERY =================

async function deleteGallery(id) {

  if (!confirm('Delete this image?')) return;

  const { error } = await supabaseClient
    .from('gallery').delete().eq('id', id);

  if (error) {
    console.error(error);
    alert('Delete failed.');
    return;
  }

  loadGallery();
}

Object.assign(siteActions, {
  'delete-gallery': (d) => deleteGallery(Number(d.id))
});
