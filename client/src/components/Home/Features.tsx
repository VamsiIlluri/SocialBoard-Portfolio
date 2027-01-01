import { CalendarDaysIcon, Wand2Icon, Share2Icon, ZapIcon, BarChart3Icon, ImageIcon } from "lucide-react";

const features = [
    {
        icon: CalendarDaysIcon,
        title: "Smart Scheduling",
        description: "Pick a date and time in your time zone and review upcoming posts in the queue.",
        color: "bg-green-50 text-green-500",
    },
    {
        icon: Wand2Icon,
        title: "AI Content Generator",
        description: "Give Gemini a short brief and choose a tone for your caption.",
        color: "bg-green-50 text-green-500",
    },

    {
        icon: BarChart3Icon,
        title: "Activity Dashboard",
        description: "Check scheduled and published totals, connected accounts and recent activity.",
        color: "bg-green-50 text-green-500",
    },
    {
        icon: Share2Icon,
        title: "Multi-Platform",
        description: "Plan posts for X, LinkedIn, Facebook and Instagram. Account connections are optional.",
        color: "bg-green-50 text-green-500",
    },
    {
        icon: ZapIcon,
        title: "Draft History",
        description: "Reopen a generated caption and edit the version you want to schedule.",
        color: "bg-green-50 text-green-500",
    },
    {
        icon: ImageIcon,
        title: "Optional Images",
        description: "Request an image when services are configured. The caption is still saved if the image request fails.",
        color: "bg-green-50 text-green-500",
    },
];

export default function Features() {
    return (
        <section id="features" className="py-24 bg-slate-50">
            <div className="max-w-6xl mx-auto px-4 sm:px-6">
                <div className="text-center mb-16">
                    <div className="mb-6 inline-flex items-center gap-1.5 bg-green-500/10 border border-green-500/15 text-green-500 text-[11px] font-medium tracking-[0.06em] uppercase px-3.5 py-1.5 rounded-full">
                        <ZapIcon className="size-3" />
                        Features
                    </div>
                    <h2 className="font-serif text-4xl sm:text-5xl font-medium leading-tight text-gray-900">
                        Tools for your
                        <br />
                        <span className="text-green-400 italic">social media workflow</span>
                    </h2>
                    <p className="mt-5 text-gray-500 max-w-xl mx-auto leading-relaxed">Start with a text draft. Add media and choose channels when you are ready.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {features.map((f) => (
                        <div key={f.title} className="bg-white rounded-2xl border border-slate-100 p-6 hover:border-slate-200 hover:shadow-md hover:shadow-slate-100 group">
                            <div className={`size-10 rounded-xl flex items-center justify-center mb-4 ${f.color}`}>
                                <f.icon className="size-5" />
                            </div>
                            <h3 className=" text-slate-900 mb-2">{f.title}</h3>
                            <p className="text-sm text-slate-500/90 leading-relaxed">{f.description}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
