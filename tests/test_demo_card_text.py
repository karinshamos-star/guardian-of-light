from pathlib import Path
from types import SimpleNamespace

from guardian_core.cards.deck import DECK
from guardian_core.reading.demo_card_text import card_text
from guardian_core.reading.engine import _card_section_text, _knowledge_package
from guardian_core.reading.lumina_cards import LUMINA_UPRIGHT

# The Fool is authored in the knowledge package, so it is deliberately not a placeholder.
AUTHORED = {"major-00"}
CARD_ART = Path(__file__).resolve().parents[1] / "src/guardian_core/api/static/assets/cards"


def test_every_unauthored_card_has_complete_placeholder_text():
    for card in DECK:
        if card["card_id"] in AUTHORED:
            continue
        parts = card_text(card["card_id"])
        assert parts is not None, card["card_id"]
        assert len(parts) == 4 and all(p.strip() for p in parts), card["card_id"]
        assert "{" not in "".join(parts), card["card_id"]


def test_every_card_renders_specific_text_in_both_orientations():
    for card in DECK:
        for orientation in ("upright", "reversed"):
            ns = SimpleNamespace(card_id=card["card_id"], name_he=card["name_he"], orientation=orientation)
            text = _card_section_text(ns)
            assert card["name_he"] in text
            assert "הוא מציע להתבונן" not in text, f"{card['card_id']} fell back to the generic theme line"


def test_every_card_has_lumina_text_naming_the_card():
    assert set(LUMINA_UPRIGHT) == {card["card_id"] for card in DECK}
    for card in DECK:
        ns = SimpleNamespace(card_id=card["card_id"], name_he=card["name_he"], orientation="upright")
        text = _card_section_text(ns)
        assert text == LUMINA_UPRIGHT[card["card_id"]]
        assert card["name_he"] in text.splitlines()[0]


def test_every_major_card_has_artwork():
    for card in DECK:
        if card["card_id"].startswith("major-"):
            assert (CARD_ART / f'{card["card_id"]}.jpg').is_file()


def test_authored_entity_wins_over_placeholder():
    fool = SimpleNamespace(card_id="major-00", name_he="השוטה", orientation="reversed")
    text = _card_section_text(fool)
    assert "והפעם הפוך" in text
    assert load_fool_essence() in text


def load_fool_essence():
    return _knowledge_package().get("tarot.card.major-00").data["core_essence"].strip()
