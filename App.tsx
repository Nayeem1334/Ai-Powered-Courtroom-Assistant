import React, { useState, useCallback, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import { Header } from './components/Header';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { Case, TranscriptLine } from './types';
import { summarizeTranscript } from './services/geminiService';
import { findCases } from './services/caseSearchService';
import { analyzeText } from './services/analysisService';

const App: React.FC = () => {
    const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
    const [summary, setSummary] = useState<string>('');
    const [relevantCases, setRelevantCases] = useState<Case[]>([]);
    const [isSummarizing, setIsSummarizing] = useState<boolean>(false);
    const [isFindingCases, setIsFindingCases] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [notification, setNotification] = useState<string | null>(null);

    useEffect(() => {
        if (notification) {
            const timer = setTimeout(() => {
                setNotification(null);
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [notification]);

    const onResult = useCallback(async (newTranscript: string) => {
        if (newTranscript.trim().length < 5) return; // Avoid analyzing tiny fragments
        
        const analysis = await analyzeText(newTranscript);
        setTranscript(prev => [
            ...prev, 
            {
                text: newTranscript,
                stress: Math.random(),
                timestamp: Date.now(),
                sentiment: analysis.sentiment,
                tone: analysis.tone,
                keywords: analysis.keywords,
            }
        ]);
    }, []);

    const { isListening, startListening, stopListening, error: recognitionError } = useSpeechRecognition({ onResult });

    const handleStartHearing = () => {
        setTranscript([]);
        setSummary('');
        setRelevantCases([]);
        setError(null);
        startListening();
    };

    const handleManualAddTranscript = async (text: string) => {
        if (!text) return;
        const analysis = await analyzeText(text);
        setTranscript(prev => [
            ...prev,
            {
                text,
                stress: 0.1,
                timestamp: Date.now(),
                sentiment: analysis.sentiment,
                tone: analysis.tone,
                keywords: analysis.keywords,
            }
        ]);
    };

    const handleGenerateSummary = async () => {
        if (transcript.length === 0) {
            setError("No transcript available to summarize.");
            return;
        }
        setIsSummarizing(true);
        setError(null);
        try {
            const fullTranscript = transcript.map(line => line.text).join(' ');
            const generatedSummary = await summarizeTranscript(fullTranscript);
            setSummary(generatedSummary);
        } catch (err) {
            setError("Failed to generate summary. Please try again.");
            console.error(err);
        } finally {
            setIsSummarizing(false);
        }
    };
    
    const handleExportSummary = () => {
        if (!summary) {
            alert("No summary to export.");
            return;
        }
        const blob = new Blob([summary], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'courtroom-summary.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleFileUpload = (files: FileList) => {
        console.log("Uploading files:", files);
        setNotification(`${files.length} document(s) selected for upload.`);
    };

    const handleFindRelevantCases = async () => {
        if (transcript.length === 0) {
            setError("No transcript available for case analysis.");
            return;
        }
        setIsFindingCases(true);
        setError(null);
        try {
            const fullTranscript = transcript.map(line => line.text).join(' ');
            const foundCases = await findCases(fullTranscript);
            setRelevantCases(foundCases);
        } catch (err) {
            setError("Failed to find relevant cases.");
            console.error(err);
        } finally {
            setIsFindingCases(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 text-gray-200 font-sans">
            <Header />
            <main className="p-4 sm:p-6 lg:p-8">
                {recognitionError && <div className="bg-red-500/20 text-red-300 p-3 rounded-lg mb-4 text-center">{recognitionError}</div>}
                {error && <div className="bg-red-500/20 text-red-300 p-3 rounded-lg mb-4 text-center">{error}</div>}
                {notification && <div className="bg-blue-500/20 text-blue-300 p-3 rounded-lg mb-4 text-center">{notification}</div>}
                <Dashboard
                    transcript={transcript}
                    summary={summary}
                    relevantCases={relevantCases}
                    isSummarizing={isSummarizing}
                    isFindingCases={isFindingCases}
                    isListening={isListening}
                    onStart={handleStartHearing}
                    onStop={stopListening}
                    onGenerateSummary={handleGenerateSummary}
                    onExportSummary={handleExportSummary}
                    onManualAddTranscript={handleManualAddTranscript}
                    onFileUpload={handleFileUpload}
                    onFindRelevantCases={handleFindRelevantCases}
                />
            </main>
        </div>
    );
};

export default App;