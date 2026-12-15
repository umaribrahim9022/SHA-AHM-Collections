import React, { useState, useEffect } from "react";
import axios from "axios";
import { API_BASE } from "../../utils/apiClient";
import { toast } from "sonner";
import { Mail, Send, Sparkles, Tag, Users, Loader2, RefreshCw } from "lucide-react";

const BASE = API_BASE;

const PRESETS = {
  "new-arrivals": {
    campaignType: "new-arrivals",
    subject: "Fresh Arrivals Just Landed — ShaAhm Collections",
    headline: "New Bridal, Festive & Stitched Arrivals",
    message:
      "Assalam-o-Alaikum! Our newest festive and luxury wear pieces have just arrived in limited quantities.\nBrowse the latest designs and reserve your outfit before stock runs out.",
    promoCode: "",
    ctaText: "Explore New Arrivals",
    ctaLink: "/new-arrivals",
  },
  "eid-sale": {
    campaignType: "eid-sale",
    subject: "Special Eid & Festive Sale — ShaAhm Collections",
    headline: "Celebrate in Style with Our Eid & Festive Sale",
    message:
      "Assalam-o-Alaikum! Enjoy special festive offers across our curated dresses.\nShop early to get your preferred size and color delivered on time.",
    promoCode: "EID15",
    ctaText: "Shop Sale Collection",
    ctaLink: "/discounts",
  },
};

const NewsletterBroadcastPage = () => {
  const [subscribers, setSubscribers] = useState([]);
  const [loadingSubscribers, setLoadingSubscribers] = useState(true);
  const [campaignType, setCampaignType] = useState("new-arrivals");
  const [subject, setSubject] = useState(PRESETS["new-arrivals"].subject);
  const [headline, setHeadline] = useState(PRESETS["new-arrivals"].headline);
  const [message, setMessage] = useState(PRESETS["new-arrivals"].message);
  const [promoCode, setPromoCode] = useState(PRESETS["new-arrivals"].promoCode);
  const [ctaText, setCtaText] = useState(PRESETS["new-arrivals"].ctaText);
  const [ctaLink, setCtaLink] = useState(PRESETS["new-arrivals"].ctaLink);
  const [sending, setSending] = useState(false);

  const loadSubscribers = async () => {
    setLoadingSubscribers(true);
    try {
      const res = await axios.get(`${BASE}/newsletter/subscribers`, {
        withCredentials: true,
      });
      setSubscribers(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load newsletter subscribers.");
    } finally {
      setLoadingSubscribers(false);
    }
  };

  useEffect(() => {
    let active = true;
    axios
      .get(`${BASE}/newsletter/subscribers`, { withCredentials: true })
      .then((res) => {
        if (active) {
          setSubscribers(Array.isArray(res.data?.data) ? res.data.data : []);
        }
      })
      .catch((err) => {
        if (active) {
          toast.error(err.response?.data?.message || "Failed to load newsletter subscribers.");
        }
      })
      .finally(() => {
        if (active) setLoadingSubscribers(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const applyPreset = (type) => {
    const preset = PRESETS[type];
    setCampaignType(type);
    if (preset) {
      setSubject(preset.subject);
      setHeadline(preset.headline);
      setMessage(preset.message);
      setPromoCode(preset.promoCode);
      setCtaText(preset.ctaText);
      setCtaLink(preset.ctaLink);
    }
  };

  const handleBroadcastSubmit = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      toast.error("Please enter both a subject and a campaign message.");
      return;
    }
    if (subscribers.length === 0) {
      toast.error("No subscribers available to receive the campaign.");
      return;
    }

    setSending(true);
    try {
      const res = await axios.post(
        `${BASE}/newsletter/broadcast`,
        {
          campaignType,
          subject: subject.trim(),
          headline: headline.trim(),
          message: message.trim(),
          promoCode: promoCode.trim(),
          ctaText: ctaText.trim(),
          ctaLink: ctaLink.trim(),
          recipients: subscribers.map((s) => s.email),
        },
        { withCredentials: true }
      );
      toast.success(res.data?.message || "Campaign broadcast sent!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send broadcast campaign.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-gray-900">Newsletter &amp; Broadcast Campaigns</h2>
            <p className="text-xs text-gray-500">
              Send New Arrivals or Eid Sale campaigns to your newsletter subscribers.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadSubscribers}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-gray-700 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Subscribers
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Campaign Composer */}
        <form
          onSubmit={handleBroadcastSubmit}
          className="lg:col-span-2 bg-white border border-[#E5E7EB] rounded-xl p-6 shadow-xs space-y-4 text-xs"
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => applyPreset("new-arrivals")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold border transition-colors cursor-pointer ${
                campaignType === "new-arrivals"
                  ? "bg-orange-600 text-white border-orange-600"
                  : "bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> New Arrivals Campaign
            </button>
            <button
              type="button"
              onClick={() => applyPreset("eid-sale")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold border transition-colors cursor-pointer ${
                campaignType === "eid-sale"
                  ? "bg-amber-600 text-white border-amber-600"
                  : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
              }`}
            >
              <Tag className="w-3.5 h-3.5" /> Eid Sale Campaign
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Email Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-orange-500"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Banner Headline</label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Campaign Message</label>
            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-orange-500"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Promo Code (Optional)</label>
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="e.g. EID15"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Button Text</label>
              <input
                type="text"
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Button Link</label>
              <input
                type="text"
                value={ctaLink}
                onChange={(e) => setCtaLink(e.target.value)}
                placeholder="/discounts or /new-arrivals"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={sending || subscribers.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-lg disabled:opacity-50 cursor-pointer"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {sending ? "Sending Broadcast..." : `Send to ${subscribers.length} Subscriber(s)`}
            </button>
          </div>
        </form>

        {/* Subscribers List */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-orange-600" />
              <h3 className="text-sm font-bold text-gray-900">
                Subscribers ({subscribers.length})
              </h3>
            </div>
          </div>

          {loadingSubscribers ? (
            <div className="py-10 flex justify-center text-gray-400">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : subscribers.length === 0 ? (
            <p className="py-8 text-center text-xs text-gray-500">
              No newsletter subscribers found yet.
            </p>
          ) : (
            <div className="max-h-96 overflow-y-auto divide-y divide-gray-100 text-xs">
              {subscribers.map((sub) => (
                <div key={sub.id || sub.email} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="font-medium text-gray-800 truncate">{sub.email}</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 shrink-0">
                    {sub.source || "subscriber"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NewsletterBroadcastPage;
