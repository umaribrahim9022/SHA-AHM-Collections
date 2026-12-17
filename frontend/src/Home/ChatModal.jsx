import React, { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import { API_BASE } from '../utils/apiClient';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { addToCart, toggleWishlist } from '../Slice/CartSlice.js';
import {
  Bot,
  X,
  Send,
  Sparkles,
  ShoppingBag,
  Loader2,
  RotateCcw,
  User,
  Heart,
  Check,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Square,
} from 'lucide-react';

const WELCOME_MSG = {
  id: 1,
  sender: 'bot',
  text: 'السلام علیکم! میں شاہ اہم کلیکشنز کا اے آئی اور وائس اسسٹنٹ ہوں۔ آپ مائیک دبا کر اردو میں برائیڈل، پارٹی ویئر، ایمبرائیڈری یا کیژول ڈریسز کے بارے میں پوچھ سکتے ہیں۔',
  createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
};

const ChatBotModal = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [addedIds, setAddedIds] = useState({});
  const [messages, setMessages] = useState([WELCOME_MSG]);

  // Voice Assistant States
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceLang, setVoiceLang] = useState('ur-PK'); // 'ur-PK' | 'en-US'
  const [availableVoices, setAvailableVoices] = useState([]);
  const [speakingMsgId, setSpeakingMsgId] = useState(null);

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const wishlistItems = useSelector((state) => state.cart.wishlistItems);
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!ttsSupported) return;
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        setAvailableVoices(voices);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [ttsSupported]);

  const stopSpeaking = useCallback(() => {
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMsgId(null);
  }, [ttsSupported]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore already stopped
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const speakText = useCallback(
    (text, msgId = null) => {
      if (!ttsSupported || !text) return;
      const isUrdu = voiceLang.startsWith('ur');
      let clean = String(text)
        .replace(/[*_`#]/g, '')
        .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (isUrdu) {
        clean = clean.replace(/Rs\.?/gi, 'روپے').replace(/PKR/gi, 'روپے');
      }
      if (!clean) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(clean);

      const voices = availableVoices.length > 0 ? availableVoices : window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        const preferred = isUrdu
          ? voices.find((v) => v.lang.toLowerCase() === 'ur-pk' && /natural|online|uzma|asad/i.test(v.name)) ||
            voices.find((v) => v.lang.toLowerCase() === 'ur-pk') ||
            voices.find((v) => v.lang.toLowerCase().startsWith('ur')) ||
            voices.find((v) => v.lang.toLowerCase() === 'hi-in')
          : voices.find((v) => v.lang.toLowerCase().startsWith('en') && /natural|online/i.test(v.name)) ||
            voices.find((v) => v.lang.toLowerCase().startsWith('en'));
        if (preferred) {
          utterance.voice = preferred;
          utterance.lang = preferred.lang;
        } else {
          utterance.lang = voiceLang;
        }
      } else {
        utterance.lang = voiceLang;
      }

      utterance.rate = isUrdu ? 0.95 : 1;
      utterance.onend = () => setSpeakingMsgId(null);
      utterance.onerror = () => setSpeakingMsgId(null);
      setSpeakingMsgId(msgId);
      window.speechSynthesis.speak(utterance);
    },
    [ttsSupported, voiceLang, availableVoices]
  );

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    return () => {
      stopListening();
      stopSpeaking();
    };
  }, [isOpen, stopListening, stopSpeaking]);

  const sendMessage = useCallback(
    async (rawText, { fromVoice = false } = {}) => {
      const userQuery = String(rawText || '').trim();
      if (!userQuery || isTyping) return;

      const userMsg = {
        id: Date.now(),
        sender: 'user',
        text: userQuery,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, userMsg]);
      setInputMessage('');
      setIsTyping(true);

      try {
        const backendUrl = API_BASE;
        const response = await axios.post(
          `${backendUrl}/chat`,
          { message: userQuery, language: voiceLang },
          { withCredentials: true }
        );

        const resData = response.data;
        if (resData && resData.success) {
          const mappedProducts = Array.isArray(resData.products)
            ? resData.products.map((p) => {
                const originalPrice = Number(p.price) || 0;
                const discount = Number(p.Discount) || 0;
                const finalPrice =
                  discount > 0
                    ? Math.round(originalPrice * (1 - discount / 100))
                    : originalPrice;

                return {
                  id: p.id,
                  title: p.title || p.name,
                  description: p.description,
                  rawPrice: finalPrice,
                  price: `Rs. ${finalPrice.toLocaleString()}`,
                  originalPrice:
                    discount > 0 ? `Rs. ${originalPrice.toLocaleString()}` : null,
                  badge: discount > 0 ? `${discount}% OFF` : null,
                  image: p.productImg,
                  productImg: p.productImg,
                  category: p.category?.name,
                };
              })
            : [];

          const cleanMessageText = (resData.message || '')
            .replace(/\*\*/g, '')
            .replace(/\\n/g, '\n')
            .trim();

          const botMsgId = Date.now() + 1;
          const replyText =
            cleanMessageText ||
            (mappedProducts.length > 0
              ? `I found ${mappedProducts.length} matching item(s) for you:`
              : 'How can I help you with our dresses today?');

          const botMsg = {
            id: botMsgId,
            sender: 'bot',
            text: replyText,
            products: mappedProducts,
            createdAt: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
          };

          setMessages((prev) => [...prev, botMsg]);

          if (voiceEnabled || fromVoice) {
            speakText(replyText, botMsgId);
          }
        } else {
          throw new Error(resData?.message || 'Failed to get response');
        }
      } catch (error) {
        console.error('Chat API Error:', error);
        const errorText = "Sorry, I couldn't fetch details right now. Please try again.";
        const errId = Date.now() + 1;
        setMessages((prev) => [
          ...prev,
          {
            id: errId,
            sender: 'bot',
            text: errorText,
            createdAt: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
          },
        ]);
      } finally {
        setIsTyping(false);
      }
    },
    [isTyping, voiceEnabled, voiceLang, speakText]
  );

  const handleSendMessage = (e) => {
    e.preventDefault();
    sendMessage(inputMessage);
  };

  const handleToggleMic = () => {
    if (!speechSupported) {
      toast.error('Voice recognition is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    if (isListening) {
      stopListening();
      return;
    }

    stopSpeaking();
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = voiceLang;
    recognition.interimResults = true;
    recognition.continuous = false;

    let finalText = '';

    recognition.onstart = () => {
      setIsListening(true);
      setInterimTranscript('');
    };

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += `${piece} `;
        } else {
          interim += piece;
        }
      }
      setInterimTranscript(interim || finalText.trim());
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed') {
        toast.error('Microphone permission denied. Please allow mic access.');
      } else if (event.error === 'audio-capture') {
        toast.error('No microphone detected on this device.');
      }
      // Suppress transient browser SpeechRecognition errors ('network', 'no-speech', 'aborted', 'service-not-allowed')
      setIsListening(false);
      setInterimTranscript('');
      recognitionRef.current = null;
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
      recognitionRef.current = null;
      const spoken = finalText.trim();
      if (spoken) {
        sendMessage(spoken, { fromVoice: true });
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleAddToCart = (product) => {
    if (!isAuthenticated) {
      toast.error('Please login first to add products to your cart.');
      setIsOpen(false);
      navigate('/login');
      return;
    }
    dispatch(
      addToCart({
        id: product.id,
        title: product.title,
        price: product.rawPrice ?? product.price,
        productImg: product.image,
        category: product.category,
        quantity: 1,
      })
    );
    toast.success('Added to cart!');
    setAddedIds((prev) => ({ ...prev, [product.id]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [product.id]: false }));
    }, 1500);
  };

  const handleToggleWishlist = (product) => {
    if (!isAuthenticated) {
      toast.error('Please login first to add products to your favorites.');
      setIsOpen(false);
      navigate('/login');
      return;
    }
    dispatch(
      toggleWishlist({
        id: product.id,
        title: product.title,
        price: product.rawPrice ?? product.price,
        productImg: product.image,
        category: product.category,
      })
    );
  };

  const isProductInWishlist = (productId) =>
    wishlistItems.some((item) => item.id === productId);

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 max-w-[calc(100vw-2rem)] font-sans">
      {/* 1. FLOATING ACTION TRIGGER BUTTON */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="relative group bg-gray-900 hover:bg-orange-500 text-white p-3.5 sm:p-4 rounded-full shadow-2xl transition-all duration-300 flex items-center gap-3 active:scale-95 border border-gray-800 cursor-pointer"
        >
          <div className="relative">
            <Bot className="w-6 h-6 text-orange-400 group-hover:text-white transition-colors" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-orange-500"></span>
            </span>
          </div>
          <span className="hidden sm:inline-block text-xs font-bold pr-1">
            Ask Sha Ahm
          </span>
        </button>
      )}

      {/* 2. CHAT MODAL CONTAINER */}
      {isOpen && (
        <div className="w-[calc(100vw-2rem)] max-w-[410px] h-[min(590px,calc(100dvh-6rem))] bg-white border border-gray-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300">
          {/* MODAL HEADER */}
          <div className="p-3 sm:p-4 bg-gray-900 text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-orange-500 flex items-center justify-center text-white shadow-md shadow-orange-500/30 shrink-0">
                <Bot className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold flex items-center gap-1.5 text-white truncate">
                  Sha Ahm AI &amp; Voice
                  <Sparkles className="w-3.5 h-3.5 text-orange-400 fill-orange-400 shrink-0" />
                </h3>
                <p className="text-[10px] text-gray-400 truncate">
                  {voiceLang === 'ur-PK' ? 'اردو وائس اور چیٹ اسسٹنٹ' : 'Chat or tap mic to speak'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {/* Language Switch (اردو / EN) */}
              <button
                type="button"
                onClick={() => setVoiceLang((prev) => (prev === 'ur-PK' ? 'en-US' : 'ur-PK'))}
                title="Switch Voice Language (اردو / English)"
                className="px-2 py-1 text-[10px] font-bold rounded-lg bg-gray-800 text-orange-300 hover:bg-gray-700 transition-colors cursor-pointer"
              >
                {voiceLang === 'ur-PK' ? 'اردو' : 'EN'}
              </button>

              {/* Auto Voice Reply Toggle */}
              {ttsSupported && (
                <button
                  type="button"
                  onClick={() => {
                    if (voiceEnabled) stopSpeaking();
                    setVoiceEnabled((prev) => !prev);
                  }}
                  title={voiceEnabled ? 'Mute Voice Replies' : 'Enable Voice Replies'}
                  className={`p-2 rounded-xl transition-colors cursor-pointer ${
                    voiceEnabled
                      ? 'text-orange-400 hover:bg-gray-800'
                      : 'text-gray-500 hover:text-white hover:bg-gray-800'
                  }`}
                >
                  {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  stopListening();
                  setMessages([WELCOME_MSG]);
                }}
                title="Reset Chat"
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* MESSAGES BODY */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-gradient-to-b from-gray-50/50 to-white dark:from-[#1b1714] dark:to-[#14110f] text-xs">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              const hasProducts = msg.products && msg.products.length > 0;
              const isThisSpeaking = speakingMsgId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-2 mb-1 px-1">
                    {!isUser ? (
                      <>
                        <span className="text-[10px] font-bold text-orange-600 flex items-center gap-1">
                          <Bot className="w-3 h-3" /> AI Assistant
                        </span>
                        {ttsSupported && msg.text && (
                          <button
                            type="button"
                            onClick={() =>
                              isThisSpeaking ? stopSpeaking() : speakText(msg.text, msg.id)
                            }
                            title={isThisSpeaking ? 'Stop speaking' : 'Listen'}
                            className="text-gray-400 hover:text-orange-500 transition-colors cursor-pointer"
                          >
                            {isThisSpeaking ? (
                              <Square className="w-3 h-3 fill-orange-500 text-orange-500" />
                            ) : (
                              <Volume2 className="w-3 h-3" />
                            )}
                          </button>
                        )}
                      </>
                    ) : (
                      <span className="text-[10px] font-bold text-gray-400 flex items-center gap-1">
                        <User className="w-3 h-3" /> You
                      </span>
                    )}
                  </div>

                  {/* Text Message Bubble */}
                  {msg.text && (
                    <div
                      dir="auto"
                      className={`max-w-[85%] px-4 py-2.5 rounded-2xl leading-relaxed shadow-xs whitespace-pre-line mb-2 ${
                        isUser
                          ? 'bg-orange-500 text-white rounded-br-none'
                          : 'bg-white text-gray-900 border border-gray-200/80 rounded-bl-none'
                      }`}
                    >
                      {msg.text}
                    </div>
                  )}

                  {/* Dynamic Product Cards */}
                  {hasProducts && (
                    <div className="w-full space-y-2">
                      {msg.products.map((product) => {
                        const inWishlist = isProductInWishlist(product.id);
                        const isAdded = addedIds[product.id];

                        return (
                          <div
                            key={product.id}
                            className="bg-white border border-gray-200 rounded-2xl p-2.5 flex items-center gap-3 shadow-xs hover:border-orange-300 transition-all relative group"
                          >
                            <img
                              src={product.image}
                              alt={product.title}
                              onClick={() => {
                                setIsOpen(false);
                                navigate(`/product/${product.id}`, { state: { product } });
                              }}
                              className="w-14 h-14 rounded-xl object-cover bg-gray-100 shrink-0 border border-gray-100 cursor-pointer"
                            />
                            <div
                              onClick={() => {
                                setIsOpen(false);
                                navigate(`/product/${product.id}`, { state: { product } });
                              }}
                              className="flex-1 min-w-0 cursor-pointer"
                            >
                              <h4 className="font-bold text-gray-900 text-[11px] truncate hover:text-orange-500">
                                {product.title}
                              </h4>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-orange-600 font-extrabold text-xs">
                                  {product.price}
                                </span>
                                {product.originalPrice && (
                                  <span className="text-[10px] text-gray-400 line-through">
                                    {product.originalPrice}
                                  </span>
                                )}
                              </div>
                              {product.category && (
                                <span className="inline-block text-[9px] font-bold text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded-md mt-1">
                                  {product.category}
                                </span>
                              )}
                            </div>

                            {/* Actions: Wishlist + Add to Cart */}
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleToggleWishlist(product)}
                                className={`p-2 rounded-xl transition-all cursor-pointer ${
                                  inWishlist
                                    ? 'bg-rose-50 text-rose-500 hover:bg-rose-100'
                                    : 'bg-gray-50 hover:bg-gray-100 text-gray-400 hover:text-rose-500'
                                }`}
                                title={inWishlist ? 'Remove from Wishlist' : 'Add to Wishlist'}
                              >
                                <Heart
                                  className={`w-4 h-4 ${inWishlist ? 'fill-rose-500' : ''}`}
                                />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleAddToCart(product)}
                                className={`p-2 rounded-xl transition-all cursor-pointer ${
                                  isAdded
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-orange-50 hover:bg-orange-500 text-orange-600 hover:text-white'
                                }`}
                                title="Add to Cart"
                              >
                                {isAdded ? (
                                  <Check className="w-4 h-4" />
                                ) : (
                                  <ShoppingBag className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <span className="text-[9px] text-gray-400 mt-1 px-1">
                    {msg.createdAt}
                  </span>
                </div>
              );
            })}

            {/* TYPING INDICATOR */}
            {isTyping && (
              <div className="flex flex-col items-start">
                <span className="text-[10px] font-bold text-orange-600 mb-1 px-1 flex items-center gap-1">
                  <Bot className="w-3 h-3" /> AI Assistant
                </span>
                <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-none px-4 py-3 flex items-center gap-1.5 shadow-xs">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-500" />
                  <span className="text-[11px] text-gray-500 font-medium">
                    Thinking &amp; searching...
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* VOICE LISTENING INDICATOR */}
          {isListening && (
            <div className="px-4 py-2 bg-red-50 border-t border-red-100 flex items-center justify-between text-xs text-red-700 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping shrink-0" />
                <span className="font-semibold truncate">
                  {interimTranscript || 'Listening... speak now'}
                </span>
              </div>
              <button
                type="button"
                onClick={stopListening}
                className="text-[11px] font-bold text-red-600 hover:underline shrink-0 ml-2 cursor-pointer"
              >
                Stop
              </button>
            </div>
          )}

          {/* INPUT FORM FOOTER */}
          <form
            onSubmit={handleSendMessage}
            className="p-3 bg-white border-t border-gray-100 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder={isListening ? 'Listening...' : 'Ask or tap mic to speak...'}
              disabled={isTyping}
              className="flex-1 py-2.5 px-3.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:outline-none focus:border-orange-500 transition-all disabled:opacity-60"
            />
            <button
              type="button"
              onClick={handleToggleMic}
              disabled={isTyping}
              title={isListening ? 'Stop Voice Input' : 'Speak (Voice Assistant)'}
              className={`p-2.5 rounded-xl transition-all flex items-center justify-center shrink-0 cursor-pointer ${
                isListening
                  ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse shadow-md shadow-red-500/30'
                  : 'bg-gray-100 hover:bg-orange-100 text-gray-700 hover:text-orange-600'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <button
              type="submit"
              disabled={!inputMessage.trim() || isTyping}
              className="p-2.5 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 text-white rounded-xl transition-all flex items-center justify-center shadow-md shadow-orange-500/20 active:scale-95 shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default ChatBotModal;
