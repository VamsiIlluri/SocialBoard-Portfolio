import { Link } from "react-router-dom";
import { ArrowRightIcon } from "lucide-react";

export default function CTA() {
    return (
        <section className="px-5 py-16">
            <div className="mx-auto max-w-5xl rounded-3xl border border-green-100 bg-green-50 p-8 text-center sm:p-16">
                <h2 className="font-serif text-4xl text-slate-900">Try SocialBoard</h2>
                <p className="mx-auto mt-4 max-w-lg text-slate-600">
                    Write a post in the scheduler or explore the team project and its setup instructions.
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
                    <Link to="/schedule" className="inline-flex items-center gap-2 rounded-full bg-green-700 px-6 py-3 font-medium text-white hover:bg-green-800">
                        Open scheduler <ArrowRightIcon className="size-4" />
                    </Link>
                    <a href="https://github.com/VamsiIlluri/SocialBoard-Portfolio#readme" className="text-slate-800 underline underline-offset-4">
                        Read the case study
                    </a>
                </div>
            </div>
        </section>
    );
}
