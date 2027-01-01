import { ArrowRightIcon, CheckCircleIcon } from "lucide-react";

const steps = [
    { step: "01", title: "Write a brief", description: "Describe the topic and audience in AI Composer, then choose a tone." },
    { step: "02", title: "Review the caption", description: "Check names and facts. Edit the caption before it goes into your queue." },
    { step: "03", title: "Save to the queue", description: "Pick channels and a time. The demo saves your post without sending it to any social network." },
];

export default function HowItWorks() {
    return (
        <section id="how-it-works" className="py-24 bg-white">
            <div className="max-w-4xl mx-auto px-4 sm:px-6">
                <div className="text-center mb-16">
                    <div className="mb-6 inline-flex items-center gap-1.5 bg-green-500/10 border border-green-500/15 text-green-500 text-[11px] font-medium tracking-[0.06em] uppercase px-3.5 py-1.5 rounded-full">
                        <CheckCircleIcon className="size-3" />
                        How it works
                    </div>
                    <h2 className="font-serif font-medium text-4xl sm:text-5xl leading-tight text-gray-900">
                        From idea to <span className="text-green-400 italic">scheduled post</span>
                    </h2>
                    <p className="mt-5 text-gray-500 max-w-lg mx-auto leading-relaxed">You can also write a post directly in the scheduler without generating a caption.</p>
                </div>

                <div className="space-y-6">
                    {steps.map((s, i) => (
                        <div key={s.step} className="flex gap-6 items-start">
                            <div className="shrink-0 size-12 rounded-2xl bg-green-50 border border-green-100 flex items-center justify-center">
                                <span className="text-sm font-medium text-green-500">{s.step}</span>
                            </div>
                            <div className="pt-1">
                                <h3 className=" text-slate-900 mb-1">{s.title}</h3>
                                <p className="text-slate-500 text-sm leading-relaxed">{s.description}</p>
                            </div>
                            {i < steps.length - 1 && (
                                <div className="hidden sm:block ml-auto shrink-0 self-center">
                                    <ArrowRightIcon className="size-4 text-slate-200" />
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
