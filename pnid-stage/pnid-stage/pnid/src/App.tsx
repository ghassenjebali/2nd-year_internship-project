import LeftBar from "./components/LeftBar";
import SchemaEditor from "./components/SchemaEditor";
import ChatbotToggle from "./components/ChatbotToggle";
import "./components/styles/SchemaEditor.css";
import './App.css'

function App() {
    return (
        <div style={{ display: "flex", height: "100vh", fontFamily: "Arial, sans-serif" }}>
            <LeftBar />
            <div style={{ flex: 1, position: "relative" }}>
                <SchemaEditor />
                <ChatbotToggle />
            </div>
        </div>
    );
}

export default App;