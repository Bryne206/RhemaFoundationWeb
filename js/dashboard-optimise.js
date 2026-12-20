// ================= OPTIMISE OLDER PHOTOS =================
// Photos uploaded before in-browser compression existed are often 2–3 MB each.
// This re-encodes them as small WebP files, uploads the new copy and points
// the row at it. Original files are left in storage untouched.

(function () {

    const btn = document.getElementById('optimise-btn');
    const status = document.getElementById('optimise-status');
    if (!btn) return;

    // table -> bucket and largest side in pixels
    const jobs = [
        { table: 'gallery', bucket: 'gallery', max: 1400 },
        { table: 'blogs', bucket: 'blogs', max: 1400 },
        { table: 'testimonials', bucket: 'testimonials', max: 320 },
        { table: 'staff', bucket: 'staff', max: 480, key: 'user_id', column: 'photo_url' }
    ];

    const LIMIT = 400 * 1024; // leave anything under 400 KB alone

    async function sizeOf(url) {
        try {
            const res = await fetch(url, { method: 'HEAD' });
            return Number(res.headers.get('content-length')) || 0;
        } catch { return 0; }
    }

    btn.addEventListener('click', async () => {

        btn.disabled = true;
        let done = 0, skipped = 0, failed = 0, saved = 0;
        const say = (msg) => { status.textContent = msg; };

        for (const job of jobs) {
            const key = job.key || 'id';
            const column = job.column || 'image_url';

            const { data, error } = await supabaseClient.from(job.table).select(`${key}, ${column}`);
            if (error || !data) continue; // table may not exist or not be readable

            for (const row of data) {
                const url = row[column];
                if (!url || /\.webp(\?|$)/i.test(url)) { skipped++; continue; }

                say(`Checking ${job.table}… (${done} optimised so far)`);
                const before = await sizeOf(url);
                if (before && before < LIMIT) { skipped++; continue; }

                try {
                    const blob = await (await fetch(url)).blob();
                    const name = (url.split('/').pop() || 'photo').split('?')[0];
                    const original = new File([blob], name, { type: blob.type || 'image/jpeg' });
                    const small = await compressImage(original, job.max, 0.8);
                    if (small === original) { skipped++; continue; }

                    const path = `${Date.now()}-${small.name}`;
                    const up = await supabaseClient.storage.from(job.bucket).upload(path, small, { contentType: 'image/webp', cacheControl: '31536000' });
                    if (up.error) throw up.error;

                    const { data: pub } = supabaseClient.storage.from(job.bucket).getPublicUrl(path);
                    const upd = await supabaseClient.from(job.table).update({ [column]: pub.publicUrl }).eq(key, row[key]);
                    if (upd.error) throw upd.error;

                    saved += (blob.size - small.size);
                    done++;
                } catch (err) {
                    console.error('Optimise failed for', url, err);
                    failed++;
                }
            }
        }

        const mb = (saved / 1024 / 1024).toFixed(1);
        say(done
            ? `Done. ${done} photo${done === 1 ? '' : 's'} optimised, about ${mb} MB lighter.${failed ? ` ${failed} couldn't be changed.` : ''}`
            : `Nothing to optimise. All photos are already small.${failed ? ` ${failed} couldn't be checked.` : ''}`);
        btn.textContent = 'Run again';
        btn.disabled = false;
    });

})();
