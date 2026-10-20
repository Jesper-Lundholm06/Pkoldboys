import { buttonClass } from '../components/ui/buttonStyles'
import ExternalLink from '../components/ui/ExternalLink'
import affisch from '../assets/Kanalslaget_2027.png'

export default function Tavlingar() {
  return (
    <div>
      <h1>Tävlingar</h1>

      <section className="mb-10 mt-6">
        <h2>Panterbowling</h2>
        <div className="card">
          <ul className="flex flex-col gap-2 text-lg">
            <li>
              <ExternalLink href="https://gobowling.se/panterbowling/tavlingar/">
                Panterbowlingens tävlingar
              </ExternalLink>
            </li>
          </ul>
        </div>
      </section>

      <img
        src={affisch}
        alt="Tävlingsaffisch: Kanalslaget 2027"
        className="my-6 w-full max-w-sm rounded-xl shadow-md"
      />

      <a
        href="/Kanalslaget_2027_anmalan_text.pdf"
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass('primary', 'no-underline')}
      >
        Anmälningslista
      </a>

      <p className="mt-8 text-lg">
        <ExternalLink href="https://bowlit.nu/league.asp?groupi=4">
          Resultat
        </ExternalLink>
      </p>
    </div>
  )
}
