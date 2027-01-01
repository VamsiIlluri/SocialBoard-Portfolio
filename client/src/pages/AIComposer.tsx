import { useEffect, useState } from "react"
import { PLATFORMS } from "../assets/assets";
import { ArrowRightIcon, CalendarIcon, ClockIcon, HistoryIcon, Loader2Icon, TimerIcon, Wand2Icon, XIcon } from "lucide-react";
import api from "../api/axios";
import toast from "react-hot-toast";


type Generation = {
  _id: string
  createdAt: string
  tone: string
  prompt: string
  content: string
  mediaUrl?: string
  mediaType?: string
}

const AIComposer = () => {

  const [prompt, setPrompt] = useState("");
  const [tone, setTone] = useState("Professional");
  const [generateImage, setGenerateImage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [generations, setGenerations] = useState<Generation[]>([])

   // Scheduling state
   const [activeScheduler, setActiveScheduler] = useState<Generation | null>(null);
   const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
   const [scheduledDate, setScheduledDate] = useState("");
   const [scheduledTime, setScheduledTime] = useState("");
   const [scheduling, setScheduling] = useState(false);

   const fetchGenerations = async () => {
    try {
      const { data } = await api.get("api/posts/generations")
      setGenerations(data)
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error?.message);
    }
   }

   useEffect(()=>{
    fetchGenerations()
   },[])

   const handleGenerate = async ()=>{
    if(!prompt.trim()){
      toast.error("Please enter a prompt");
      return;
    }
    setLoading(true)
    try {
      const { data } = await api.post("/api/posts/generate", {prompt, tone, generateImage});
      setGenerations(previous => [data, ...previous]);
      setActiveScheduler(data)
      setGenerateImage(false)
      if (generateImage && !data.mediaUrl) {
        toast("Caption saved. The image was unavailable.")
      } else {
        toast.success("Draft saved")
      }
    } catch (error: any) {
       toast.error(error?.response?.data?.message || error?.message);
    }finally{
      setLoading(false)
    }
   }

   const handleSchedule = async ()=>{
    if (!activeScheduler || scheduling) return;
    if (!activeScheduler.content.trim()) return toast.error("Add a caption first.");
    if (selectedPlatforms.includes("instagram") && !activeScheduler.mediaUrl) {
      return toast.error("Instagram requires an image or video.");
    }
    if(selectedPlatforms.length === 0){
       toast.error("Select at least one platform");
      return;
    }
    if(!scheduledDate || !scheduledTime){
      toast.error("Select date and time");
      return;
    }

    const scheduledFor = new Date(`${scheduledDate}T${scheduledTime}`).toISOString()
    setScheduling(true);
    try {
      await api.post("/api/posts", {
        content: activeScheduler.content,
        mediaUrl: activeScheduler.mediaUrl,
        mediaType: activeScheduler.mediaType,
        platforms: selectedPlatforms,
        scheduledFor,
      })
        toast.success("Saved to the queue");
        setActiveScheduler(null)
        setSelectedPlatforms([]);
        setScheduledDate("");
        setScheduledTime("");
    } catch (error:any) {
      toast.error(error?.response?.data?.message || "Failed to schedule");
    }finally{
      setScheduling(false);
    }
   }

   const tones = ["Professional", "Creative", "Funny", "Minimalist", "Excited"];

  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-20 animate-in fade-in duration-700">
      {/* Input Section */}
      <div className="space-y-6 text-center mt-20">
        <h1 className="text-3xl text-slate-700 tracking-tight">What should we create today?</h1>
        <div className="relative group mt-12">
          <textarea aria-label="Post idea" disabled={loading}
          className="w-full px-6 py-6 bg-white border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 outline-none focus:border-slate-400 transition resize-none h-48 pb-16"
          placeholder="Share your idea... (e.g. A post about the launch of our new eco-friendly coffee beans)" value={prompt} onChange={(e)=> setPrompt(e.target.value)}/>
          <div className="mt-2 flex flex-wrap items-center justify-end gap-3 text-sm sm:absolute sm:bottom-4 sm:right-2.5">

            <button aria-pressed={generateImage} disabled={loading} onClick={()=> setGenerateImage(!generateImage)} className="flex items-center gap-3 bg-green-50 py-2 px-3 rounded-lg">
              <span>AI Image</span>
              <div className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${generateImage ? "bg-green-500" : "bg-slate-200"}`}>
                <span className={`pointer-events-none size-4 transform translate-y-0.5 rounded-full bg-white transition ${generateImage ? "translate-x-4.5" : "translate-x-0.5"}`}/>
              </div>
            </button>

            <button onClick={handleGenerate} disabled={loading} className="bg-slate-900 hover:bg-slate-800 text-white flex items-center gap-2 px-4 py-2 rounded-lg">
              {loading ? (
                <>
                  <Loader2Icon className="size-4 animate-spin"/>
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  Generate
                  <ArrowRightIcon className="size-4"/>
                </>
              )}
            </button>

          </div>
        </div>

        <p className="text-sm text-slate-500" role="status">
          {generateImage ? "This draft may use image credits. The switch resets after generation." : "Text only. Images are optional and may use credits."}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
              {tones.map((t)=>(
                <button key={t} disabled={loading} onClick={()=> setTone(t) } className={`px-4 py-1.5 rounded-full text-sm transition-all border ${tone === t ? "bg-green-500 border-green-500 text-white" : "bg-white border-slate-200 text-slate-500 hover:border-slate-300"}`}>
                  {t}
                </button>
              ))}
        </div>
      </div>

      {/* AI Generated Posts */}
      <div className="space-y-6 pt-12 border-t border-slate-100">
          <div className="flex items-center justify-between text-slate-600">
            <div className="flex items-center gap-2">
              <HistoryIcon className="size-5"/>
              <h2 className="text-xl">Recent Generations</h2>
            </div>
            <span className="text-sm text-slate-500 bg-slate-50 px-2">{generations.length} total</span>
          </div>

           <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {generations.map((gen)=>(
                <div key={gen._id} className="group bg-white rounded-2xl border border-slate-100 p-5 hover:border-green-200 transition-all relative overflow-hidden">
                  <div className="flex flex-col h-full space-y-4">

                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400 uppercase tracking-widest">{new Date(gen.createdAt).toLocaleString()}</span>
                      <span className="text-xs text-green-500 bg-green-50 px-2 py-0.5 rounded-md">{gen.tone}</span>
                    </div>

                    <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed flex-1">{gen.content}</p>

                    {gen.mediaUrl && (
                      <div className="rounded-xl overflow-hidden border border-slate-50 bg-slate-50">
                        <img src={gen.mediaUrl} alt="Gen" className="w-full aspect-video object-cover opacity-90 group-hover:opacity-100 transition-opacity"/>
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-2">
                      <button 
                      onClick={()=> setActiveScheduler(gen)}
                      className="flex-1 bg-slate-100 hover:bg-green-500 hover:text-white text-slate-600 text-xs py-2.5 rounded-lg transition-all">
                        Review draft
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {
                generations.length === 0 && (
                  <div className="col-span-full py-20 text-center space-y-2">
                    <div className="size-12 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto text-slate-300">
                      <Wand2Icon className="size-6" />
                    </div>
                    <p className="text-slate-400 text-sm">No content generated yet. Try generating some content using the AI.</p>
                  </div>
                )
              }
          </div>
      </div>

      {/* Scheduler Modal */}
      {activeScheduler && (
        <div className="fixed inset-0 min-h-screen z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-300">
          <div role="dialog" aria-labelledby="review-title" className="bg-white rounded-xl shadow-2xl w-full max-w-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">

            <div className="flex items-center justify-between px-8 py-4 border-b border-slate-100 bg-slate-50/30">
              <h3 id="review-title" className="text-slate-900">Review draft</h3>
              <button aria-label="Close review" disabled={scheduling} onClick={()=> { setActiveScheduler(null); setSelectedPlatforms([]); setScheduledDate(""); setScheduledTime(""); }} className="p-2 rounded-full hover:bg-slate-100 text-slate-400 transition-colors">
                <XIcon className="size-5"/>
              </button>
            </div>

            <div className="overflow-y-auto p-4 sm:p-6 space-y-4">
              <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 space-y-4">
                <p className="text-slate-800 text-sm leading-relaxed whitespace-pre-wrap">{activeScheduler.prompt}</p>
              </div>

              <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 space-y-4">
                <label htmlFor="caption" className="text-sm font-medium">Caption for this post</label>
                <textarea id="caption" className="mt-2 w-full min-h-36 rounded-lg border border-slate-200 bg-white p-3 text-sm"
                  value={activeScheduler.content}
                  onChange={e => setActiveScheduler({ ...activeScheduler, content: e.target.value })}/>
                <p className="text-xs text-slate-500">Edits apply to the queued post. The original draft stays in history.</p>
                {activeScheduler.mediaUrl && <img src={activeScheduler.mediaUrl} alt="preview" className="w-full aspect-video object-cover rounded-xl border border-slate-200 shadow-sm"/>}
              </div>

            <div className="border-t border-slate-100 pt-4 space-y-4">
              <p className="text-sm text-slate-600">Demo mode saves posts to the queue. Automatic publishing is off.</p>
              {/* Options */}
              <div className="space-y-6">
                <div>
                  <label className="block text-xs text-slate-600 uppercase tracking-widest mb-4">Select Channels</label>
                  <div className="flex flex-wrap gap-2">
                    {PLATFORMS.map((p)=>{
                      const active = selectedPlatforms.includes(p.id);
                      return (
                        <button key={p.id} aria-label={p.name} aria-pressed={active} onClick={()=> setSelectedPlatforms((prev)=> (prev.includes(p.id) ? prev.filter((x)=>x !== p.id) : [...prev, p.id]))}
                        className={`p-2.5 rounded-md border text-xs ${active ? "bg-green-500/80 text-white" : "bg-white border-slate-200 text-slate-400 hover:border-slate-300"}`}>
                          <p.icon className="size-4.5"/>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="relative">
                    <CalendarIcon className="size-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"/>
                    <input type="date" aria-label="Scheduled date" className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-md text-slate-900 text-sm focus:outline-none transition-all" value={scheduledDate} onChange={(e)=>setScheduledDate(e.target.value)}/>
                  </div>
                  <div className="relative">
                    <ClockIcon className="size-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"/>
                    <input type="time" aria-label="Scheduled time" className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-md text-slate-900 text-sm focus:outline-none transition-all" value={scheduledTime} onChange={(e)=>setScheduledTime(e.target.value)}/>
                  </div>
                </div>
              </div>
              <button disabled={scheduling} onClick={handleSchedule} className="w-full flex items-center justify-center gap-2 py-3 rounded-md  bg-slate-200 text-slate-700 hover:bg-green-500 hover:text-white transition">
                {scheduling ? <Loader2Icon className="size-4 animate-spin"/> : <TimerIcon className="size-4"/>}
                 Add to queue
              </button>
            </div>
            </div>

          </div>
        </div>
      )}
    </div>
  )
}

export default AIComposer