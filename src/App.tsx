import caseData from './data/cases/case-1.json'
import type { Case } from './types'
import { SuspectCard } from './components/SuspectCard'
 
const currentCase = caseData as Case

function App() {
    return (
        <main className="p-8">
            <h1 className="text-3xl font-bold">{currentCase.title}</h1>
            <p className="mt-2 text-gray-600"> 
                {currentCase.place} - {currentCase.time}</p>
            <p className="mt-4">{currentCase.description}</p>
            <h2 className="text-2xl font-bold mt-6">Mistenkte</h2>
            <ul className="mt-4" >
                {currentCase.suspects.map((suspect) => 
                 (<li key={suspect.id}> 
                    <SuspectCard suspect={suspect} />
                  </li>
                ))}
            </ul>
        </main>
    )
}

export default App;