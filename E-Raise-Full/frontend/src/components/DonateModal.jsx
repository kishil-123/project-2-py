import { useState } from 'react';
import { useCampaigns } from '../context/CampaignContext';
import { resolveUploadUrl } from '../api';
import './DonateModal.css';

const PRESETS = [500, 1000, 2500, 5000];

export default function DonateModal({ campaign, onClose, onSuccess }) {
  const { generateVerificationCode, submitPendingPayment } = useCampaigns();
  const [amount, setAmount]       = useState('');
  const [custom, setCustom]       = useState(false);
  const [name, setName]           = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [step, setStep]           = useState(1); // 1=amount, 2=details, 3=pay, 4=done
  const [error, setError]         = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [copied, setCopied]       = useState(false);
  const [loadingCode, setLoadingCode] = useState(false);
  const [submitting, setSubmitting]   = useState(false);

  const handlePreset = (val) => { setAmount(val); setCustom(false); };

  const handleNext = () => {
    if (!amount || Number(amount) < 10) {
      setError('Please enter an amount of at least Rs 10.');
      return;
    }
    setError('');
    setStep(2);
  };

  // The system — never the donor — generates the unique remark/verification code.
  const handleToPayment = async () => {
    setError('');
    setLoadingCode(true);
    try {
      const code = await generateVerificationCode(campaign.id);
      setVerificationCode(code);
      setStep(3);
    } catch (err) {
      setError(err.message || 'Could not generate a verification code. Please try again.');
    } finally {
      setLoadingCode(false);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(verificationCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      await submitPendingPayment(campaign.id, amount, anonymous ? 'Anonymous' : name, verificationCode);
      onSuccess && onSuccess(campaign.id, campaign.title, amount, anonymous ? 'Anonymous' : name);
      setStep(4);
    } catch (err) {
      setError(err.message || 'Could not record your payment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>

        {/* Step 1: Amount */}
        {step === 1 && (
          <div className="modal-body fade-up">
            <p className="modal-eyebrow">Donating to</p>
            <h2 className="modal-title">{campaign.title}</h2>
            <p className="modal-label">Choose amount (NPR)</p>
            <div className="preset-grid">
              {PRESETS.map((p) => (
                <button key={p} className={`preset-btn ${amount === p && !custom ? 'active' : ''}`} onClick={() => handlePreset(p)}>
                  Rs {p.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
            <button className="custom-toggle" onClick={() => { setCustom(true); setAmount(''); }}>
              Enter custom amount
            </button>
            {custom && (
              <div className="input-group">
                <span className="input-prefix">Rs</span>
                <input type="number" min="10" placeholder="e.g. 3000" value={amount} onChange={(e) => setAmount(e.target.value)} className="modal-input" autoFocus />
              </div>
            )}
            {error && <p className="modal-error">{error}</p>}
            <button className="btn btn-primary btn-lg modal-cta" onClick={handleNext}>Continue →</button>
          </div>
        )}

        {/* Step 2: Donor Details */}
        {step === 2 && (
          <div className="modal-body fade-up">
            <h2 className="modal-title">Your details</h2>
            <label className="modal-label">
              Your name (optional)
              <input className="modal-input" type="text" placeholder="Namrata Karki" value={name} onChange={(e) => setName(e.target.value)} disabled={anonymous} />
            </label>
            <label className="checkbox-label" style={{ marginTop: '8px', marginBottom: '16px' }}>
              <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
              Donate anonymously
            </label>
            <div className="confirm-summary">
              <span>Amount</span>
              <strong>Rs {Number(amount).toLocaleString('en-IN')}</strong>
            </div>
            {error && <p className="modal-error">{error}</p>}
            <button className="btn btn-primary btn-lg modal-cta" onClick={handleToPayment} disabled={loadingCode}>
              {loadingCode ? 'Generating your code…' : 'Proceed to Payment →'}
            </button>
            <button className="back-link" onClick={() => setStep(1)}>← Back</button>
          </div>
        )}

        {/* Step 3: Payment Instructions */}
        {step === 3 && (
          <div className="modal-body fade-up">
            <h2 className="modal-title">Complete your payment</h2>
            <p className="modal-sub">Send Rs <strong>{Number(amount).toLocaleString('en-IN')}</strong> to the following account:</p>

            {campaign.bankName ? (
              <div className="payment-details-box">
                <div className="payment-detail-row">
                  <span className="pd-label">Bank</span>
                  <span className="pd-value">{campaign.bankName}</span>
                </div>
                <div className="payment-detail-row">
                  <span className="pd-label">Account Name</span>
                  <span className="pd-value">{campaign.accountHolder}</span>
                </div>
                <div className="payment-detail-row">
                  <span className="pd-label">Account No.</span>
                  <span className="pd-value">{campaign.bankAccount}</span>
                </div>
              </div>
            ) : (
              <div className="payment-details-box">
                <p style={{ color: 'var(--ink-mid)', fontSize: '0.88rem' }}>Contact the campaign organizer for payment details.</p>
              </div>
            )}

            {campaign.qrImage && (
              <div style={{ textAlign: 'center', marginBottom: '18px' }}>
                <p className="modal-label">Or scan the QR code:</p>
                <img src={resolveUploadUrl(campaign.qrImage)} alt="Payment QR" style={{ width: 140, height: 140, objectFit: 'contain', border: '1px solid var(--border)', borderRadius: 8 }} />
              </div>
            )}

            <div className="verification-box">
              <p className="vcode-title">Your unique remark code</p>
              <p className="vcode-desc">
                Copy this code and paste it into your mobile banking app's <strong>remarks / purpose</strong>{' '}
                field when you send the payment — don't type anything else there. The organization's admin
                uses this exact code to find and verify your transaction.
              </p>
              <div className="vcode-display">
                <span className="vcode">{verificationCode}</span>
                <button className="copy-btn" onClick={handleCopyCode}>{copied ? 'Copied' : 'Copy'}</button>
              </div>
            </div>

            {error && <p className="modal-error">{error}</p>}

            <button className="btn btn-primary btn-lg modal-cta" onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Recording…' : "I've Sent the Payment"}
            </button>
            <button className="back-link" onClick={() => setStep(2)}>← Back</button>
          </div>
        )}

        {/* Step 4: Done */}
        {step === 4 && (
          <div className="modal-body modal-success fade-up">
            <h2 className="modal-title">Thank you!</h2>
            <p className="success-msg">
              Your donation of <strong>Rs {Number(amount).toLocaleString('en-IN')}</strong> is being reviewed by the campaign admin.
              Once they find your remark code on their bank statement, your name will appear on the campaign page as a donor.
            </p>
            <div className="success-code-note">
              Your remark code: <strong>{verificationCode}</strong>
            </div>
            <button className="btn btn-primary btn-lg modal-cta" onClick={onClose}>Back to Campaign</button>
          </div>
        )}
      </div>
    </div>
  );
}
