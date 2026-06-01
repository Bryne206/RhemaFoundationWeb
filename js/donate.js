document.addEventListener('DOMContentLoaded', () => {

  // ================= CONFIG =================

  const PAYSTACK_PUBLIC_KEY = CONFIG.PAYSTACK_PUBLIC_KEY;

  const amountBtns =
    document.querySelectorAll('.amount-btn');

  const customInput =
    document.getElementById('custom-amount');

  let selectedAmount = 20;


  // ================= AMOUNT SELECTION =================

  amountBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      amountBtns.forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedAmount = parseInt(btn.getAttribute('data-amount'));
      customInput.value = '';
    });
  });

  customInput.addEventListener('input', () => {
    amountBtns.forEach((b) => b.classList.remove('selected'));
    selectedAmount = parseInt(customInput.value) || 0;
  });


  // ================= OPEN / CLOSE MODAL =================

  function openDonateModal() {
    document.getElementById('donate-modal').style.display = 'flex';
  }

  function closeDonateModal() {
    document.getElementById('donate-modal').style.display = 'none';
  }


  // ================= LAUNCH PAYSTACK =================

  function launchPaystack() {

    const email =
      document.getElementById('donor-email').value.trim();

    const finalAmount =
      customInput.value
        ? parseInt(customInput.value)
        : selectedAmount;

    if (!email) {
      alert('Please enter your email address.');
      return;
    }

    if (!finalAmount || finalAmount < 1) {
      alert('Please select or enter a donation amount.');
      return;
    }

    if (typeof PaystackPop === 'undefined') {
      alert('Payment system is still loading. Please try again in a moment.');
      return;
    }

    const handler = PaystackPop.setup({

      key: PAYSTACK_PUBLIC_KEY,
      email: email,
      amount: finalAmount * 100,
      currency: 'GHS',
      label: 'Rhema Foundation Donation',

      metadata: {
        custom_fields: [{
          display_name: 'Donation For',
          variable_name: 'donation_for',
          value: 'Rhema Foundation'
        }]
      },

      // ================= PAYMENT SUCCESS =================

      callback: function (response) {
        supabaseClient
          .from('donations')
          .insert([{
            donor_email: email,
            amount: finalAmount,
            reference: response.reference,
            status: 'success'
          }])
          .then(({ error }) => {
            if (error) {
              console.error('Supabase error:', error);
              return;
            }
            closeDonateModal();
            showSuccessMessage(email, finalAmount, response.reference);
          });
      },

      onClose: function () {
        console.log('Donation popup closed.');
      }

    });

    handler.openIframe();
  }


  // ================= SUCCESS MESSAGE =================

  function showSuccessMessage(email, amount, reference) {

    const modal = document.createElement('div');

    modal.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.75);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 99999;
      padding: 20px;
    `;

    modal.innerHTML = `
      <div style="
        background: white;
        border-radius: 20px;
        padding: 50px 40px;
        max-width: 480px;
        width: 100%;
        text-align: center;
        box-shadow: 0 20px 60px rgba(0,0,0,0.2);
      ">
        <div style="font-size: 3.5rem; margin-bottom: 20px;">🙏</div>
        <h2 style="font-size: 1.8rem; color: #07101f; margin-bottom: 15px;">Thank You!</h2>
        <p style="color: #555; line-height: 1.8; margin-bottom: 10px;">
          Your donation of <strong>GHS ${amount}</strong> has been received.
        </p>
        <p style="font-size: 0.85rem; color: #999; margin-bottom: 30px;">
          Reference: ${reference}
        </p>
        <button
          onclick="this.closest('div').parentElement.remove()"
          style="
            padding: 14px 40px;
            border: none;
            border-radius: 40px;
            background: linear-gradient(135deg, #2DA8FF, #0057C8);
            color: white;
            cursor: pointer;
            font-size: 1rem;
            font-family: 'Poppins', sans-serif;
          "
        >Close</button>
      </div>
    `;

    document.body.appendChild(modal);
  }


  // ================= EXPOSE GLOBALS =================

  window.openDonateModal = openDonateModal;
  window.closeDonateModal = closeDonateModal;
  window.launchPaystack = launchPaystack;

});