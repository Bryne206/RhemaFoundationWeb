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
        // The server confirms the payment with Paystack and records it.
        supabaseClient.functions
          .invoke('verify-payment', { body: { reference: response.reference } })
          .then(({ data, error }) => {
            closeDonateModal();
            if (error || !data?.ok) {
              console.error('Payment verification failed:', error || data);
              showSuccessMessage(finalAmount, response.reference, true);
              return;
            }
            showSuccessMessage(data.amount, data.reference, false);
          });
      },

      onClose: function () {
        console.log('Donation popup closed.');
      }

    });

    handler.openIframe();
  }


  // ================= SUCCESS MESSAGE =================

  function showSuccessMessage(amount, reference, unverified) {

    const modal = document.createElement('div');

    modal.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(14,24,40,0.7);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 99999;
      padding: 20px;
    `;

    modal.innerHTML = `
      <div style="
        background: #fff;
        border-radius: 14px;
        padding: 40px 32px 32px;
        max-width: 440px;
        width: 100%;
        text-align: left;
        font-family: 'Poppins', sans-serif;
        color: #14233a;
      ">
        <h2 style="font-size: 1.7rem; font-weight: 700; margin-bottom: 12px;">Thank you.</h2>
        <p style="color: #3c4758; line-height: 1.7; margin-bottom: 8px;">
          We've received your gift of <strong>GHS ${escapeHtmlText(amount)}</strong>.
        </p>
        ${unverified ? `<p style="font-size: 0.9rem; color: #3c4758; line-height: 1.6; margin-bottom: 8px;">
          We're still confirming it with Paystack. If you don't get a receipt by email, contact us with the reference below.
        </p>` : ''}
        <p style="font-size: 0.85rem; color: #667085; margin-bottom: 24px;">
          Reference: ${escapeHtmlText(reference)}
        </p>
        <button
          type="button" data-close
          style="
            padding: 12px 28px;
            border: none;
            border-radius: 999px;
            background: #1d6fd6;
            color: #fff;
            cursor: pointer;
            font-size: 0.95rem;
            font-family: inherit;
          "
        >Close</button>
      </div>
    `;

    modal.querySelector('[data-close]').addEventListener('click', () => modal.remove());
    document.body.appendChild(modal);
  }


  // ================= BUTTON ACTIONS =================

  Object.assign(siteActions, {
    'open-donate': openDonateModal,
    'close-donate': closeDonateModal,
    'pay': launchPaystack
  });

  // The app's Donate shortcut opens the homepage at #donate.
  if (location.hash === '#donate') {
    openDonateModal();
    history.replaceState(null, '', location.pathname + location.search);
  }

});