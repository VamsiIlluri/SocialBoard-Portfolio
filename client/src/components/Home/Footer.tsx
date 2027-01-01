export default function Footer() {
    return (
        <footer className="border-t border-slate-200 bg-slate-50">
            <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-6 py-8 text-sm text-slate-600">
                <span>SocialBoard · Lewis University · Fall 2026</span>
                <nav aria-label="Footer" className="flex flex-wrap gap-5">
                    <a className="hover:underline" href="#features">Features</a>
                    <a className="hover:underline" href="#how-it-works">How it works</a>
                    <a className="hover:underline" href="https://github.com/VamsiIlluri/SocialBoard-Portfolio">GitHub</a>
                </nav>
            </div>
        </footer>
    );
}
