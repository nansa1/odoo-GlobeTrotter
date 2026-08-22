"""
Runs on every startup. Idempotent: only inserts what's missing, never
overwrites or deletes anything a user has changed.

Add new permission codes to DEFAULT_PERMISSIONS as your app grows -- they'll
show up automatically next restart and can be attached to roles from the
System Settings -> Roles screen.
"""
from sqlalchemy.orm import Session

from app.models.permission import Permission
from app.models.role import Role
from app.models.setup_state import SetupState
from app.models.user import User

from app.models.catalog import City, CatalogActivity
from app.models.community import CommunityPost

DEFAULT_PERMISSIONS = [
    ("users:read", "View admin users"),
    ("users:manage", "Create, edit, disable, and delete admin users"),
    ("roles:read", "View roles and permissions"),
    ("roles:manage", "Create, edit, and delete roles"),
    ("settings:view", "View system settings area"),
    ("admin:analytics", "View the Admin Panel (platform stats, trends, user management)"),
]


def seed_permissions(db: Session) -> list[Permission]:
    existing = {p.code: p for p in db.query(Permission).all()}
    created = []
    for code, description in DEFAULT_PERMISSIONS:
        if code not in existing:
            perm = Permission(code=code, description=description)
            db.add(perm)
            created.append(perm)
    if created:
        db.flush()
    db.commit()
    return db.query(Permission).all()


def seed_admin_role(db: Session, all_permissions: list[Permission]) -> Role:
    role = db.query(Role).filter(Role.name == "admin").first()
    if not role:
        role = Role(name="admin", description="Full access to everything", is_system=True)
        db.add(role)
        db.flush()

    # keep the system admin role in sync with every known permission
    role.permissions = all_permissions
    db.commit()
    return role


def seed_member_role(db: Session) -> Role:
    """
    Default role handed to anyone who signs up from the public /register
    screen. Deliberately zero permissions -- it just marks them as a normal
    signed-in user with no System Settings access. Give it permissions from
    the Roles screen if you want self-registered users to see more.
    """
    role = db.query(Role).filter(Role.name == "member").first()
    if not role:
        role = Role(name="member", description="Default role for self-registered users", is_system=True)
        db.add(role)
        db.commit()
    return role


def seed_setup_state(db: Session) -> None:
    state = db.query(SetupState).filter(SetupState.id == 1).first()
    if state:
        return

    # if a user already exists (e.g. DB carried over from before this table
    # existed), treat setup as already completed instead of relocking the app
    already_has_users = db.query(User).first() is not None
    state = SetupState(id=1, is_completed=already_has_users)
    db.add(state)
    db.commit()


def run_seed(db: Session) -> None:
    perms = seed_permissions(db)
    seed_admin_role(db, perms)
    seed_member_role(db)
    seed_setup_state(db)
    seed_catalog(db)
    seed_community_posts(db)


CATALOG_CITIES = [
    # name, country, region, cost_index, popularity
    ("Goa", "India", "South Asia", "budget", 95),
    ("Jaipur", "India", "South Asia", "budget", 88),
    ("Manali", "India", "South Asia", "budget", 80),
    ("Bali", "Indonesia", "Southeast Asia", "budget", 97),
    ("Bangkok", "Thailand", "Southeast Asia", "budget", 92),
    ("Singapore", "Singapore", "Southeast Asia", "expensive", 85),
    ("Tokyo", "Japan", "East Asia", "expensive", 96),
    ("Dubai", "UAE", "Middle East", "expensive", 90),
    ("Paris", "France", "Western Europe", "expensive", 98),
    ("Rome", "Italy", "Western Europe", "moderate", 91),
    ("Barcelona", "Spain", "Western Europe", "moderate", 87),
    ("Amsterdam", "Netherlands", "Western Europe", "moderate", 82),
    ("London", "United Kingdom", "Western Europe", "expensive", 93),
    ("New York", "United States", "North America", "expensive", 94),
    ("Cape Town", "South Africa", "Africa", "moderate", 78),
]

# (city_name, activity_name, category, typical_cost, description)
CATALOG_ACTIVITIES = [
    ("Goa", "Beach hopping (Baga to Anjuna)", "Sightseeing", 0, "Free -- just a scooter and a day"),
    ("Goa", "Parasailing", "Adventure", 1500, "15-min flight over the coast"),
    ("Goa", "Sunset cruise", "Entertainment", 800, "Mandovi river cruise with live music"),
    ("Goa", "Beach shack seafood dinner", "Food", 1200, "Fresh catch, candlelit tables"),
    ("Goa", "Old Goa churches tour", "Sightseeing", 300, "Basilica of Bom Jesus + Se Cathedral"),

    ("Jaipur", "Amber Fort visit", "Sightseeing", 500, "Elephant or jeep ride up included"),
    ("Jaipur", "Hawa Mahal photo stop", "Sightseeing", 200, "Iconic pink sandstone facade"),
    ("Jaipur", "Rajasthani thali dinner", "Food", 600, "Unlimited traditional courses"),
    ("Jaipur", "Chokhi Dhani cultural village", "Entertainment", 900, "Folk dance, puppet shows, dinner"),

    ("Manali", "Solang Valley paragliding", "Adventure", 2000, "Tandem flight with instructor"),
    ("Manali", "Rohtang Pass day trip", "Sightseeing", 1500, "Permit + shared cab"),
    ("Manali", "River rafting on the Beas", "Adventure", 1000, "14km stretch, grade 2-3 rapids"),
    ("Manali", "Old Manali cafe hopping", "Food", 500, "Backpacker cafe strip"),

    ("Bali", "Uluwatu Temple + Kecak dance", "Sightseeing", 15, "Sunset temple with fire dance show"),
    ("Bali", "Ubud rice terrace trek", "Sightseeing", 10, "Tegalalang terraces, guided walk"),
    ("Bali", "Surfing lesson at Kuta Beach", "Adventure", 25, "2-hour beginner lesson"),
    ("Bali", "Balinese cooking class", "Food", 30, "Market visit + hands-on cooking"),
    ("Bali", "Mount Batur sunrise trek", "Adventure", 40, "Early start, guide + breakfast included"),

    ("Bangkok", "Grand Palace tour", "Sightseeing", 15, "Wat Phra Kaew included"),
    ("Bangkok", "Chatuchak weekend market", "Shopping", 0, "Entry free, bring cash for shopping"),
    ("Bangkok", "Street food tour, Chinatown", "Food", 25, "Guided tastings, 6+ stops"),
    ("Bangkok", "Chao Phraya river cruise", "Entertainment", 20, "Dinner cruise with skyline views"),

    ("Singapore", "Gardens by the Bay", "Sightseeing", 20, "Cloud Forest + Flower Dome"),
    ("Singapore", "Universal Studios", "Entertainment", 75, "Full-day park ticket"),
    ("Singapore", "Hawker centre food crawl", "Food", 15, "Maxwell or Lau Pa Sat"),

    ("Tokyo", "Senso-ji Temple, Asakusa", "Sightseeing", 0, "Free to enter"),
    ("Tokyo", "TeamLab digital art museum", "Entertainment", 30, "Immersive light installations"),
    ("Tokyo", "Tsukiji outer market food tour", "Food", 25, "Fresh sushi breakfast"),
    ("Tokyo", "Shibuya crossing + shopping", "Shopping", 0, "Free -- iconic crossing photo stop"),

    ("Dubai", "Burj Khalifa observation deck", "Sightseeing", 40, "Level 124/125 tickets"),
    ("Dubai", "Desert safari + BBQ dinner", "Adventure", 55, "Dune bashing, camel ride, dinner"),
    ("Dubai", "Dubai Mall + Fountain show", "Shopping", 0, "Free fountain show, mall entry free"),

    ("Paris", "Eiffel Tower summit", "Sightseeing", 30, "Elevator to the top"),
    ("Paris", "Louvre Museum", "Sightseeing", 20, "Pre-book to skip the line"),
    ("Paris", "Seine river dinner cruise", "Food", 90, "3-course meal with views"),
    ("Paris", "Montmartre walking tour", "Sightseeing", 0, "Self-guided, free"),

    ("Rome", "Colosseum + Roman Forum", "Sightseeing", 25, "Combined ticket"),
    ("Rome", "Vatican Museums + Sistine Chapel", "Sightseeing", 30, "Book ahead for timed entry"),
    ("Rome", "Trastevere food crawl", "Food", 45, "Pasta, gelato, wine tasting"),

    ("Barcelona", "Sagrada Familia tour", "Sightseeing", 30, "Gaudi's unfinished masterpiece"),
    ("Barcelona", "Park Guell", "Sightseeing", 15, "Mosaic park, book timed slot"),
    ("Barcelona", "Tapas crawl, El Born", "Food", 40, "4-5 stops, local guide"),

    ("Amsterdam", "Van Gogh Museum", "Sightseeing", 22, "Pre-book online"),
    ("Amsterdam", "Canal cruise", "Sightseeing", 18, "1-hour boat tour"),
    ("Amsterdam", "Bike tour of the city", "Adventure", 25, "3-hour guided ride"),

    ("London", "Tower of London", "Sightseeing", 35, "Crown Jewels included"),
    ("London", "West End musical", "Entertainment", 70, "Prices vary by show/seat"),
    ("London", "Borough Market food tour", "Food", 30, "Guided tastings"),

    ("New York", "Statue of Liberty + Ellis Island", "Sightseeing", 25, "Ferry ticket included"),
    ("New York", "Broadway show", "Entertainment", 120, "Prices vary widely by show"),
    ("New York", "Top of the Rock observation deck", "Sightseeing", 40, "Skyline views incl. Empire State"),

    ("Cape Town", "Table Mountain cableway", "Sightseeing", 20, "Weather-dependent, book flexible time"),
    ("Cape Town", "Cape Peninsula tour", "Sightseeing", 55, "Full-day, incl. Cape Point + penguins"),
    ("Cape Town", "Wine tasting, Stellenbosch", "Food", 35, "Half-day, 3 vineyards"),
]


def seed_catalog(db: Session) -> None:
    if db.query(City).first():
        return  # already seeded

    city_rows: dict[str, City] = {}
    for name, country, region, cost_index, popularity in CATALOG_CITIES:
        city = City(name=name, country=country, region=region, cost_index=cost_index, popularity=popularity)
        db.add(city)
        city_rows[name] = city
    db.flush()

    for city_name, activity_name, category, cost, description in CATALOG_ACTIVITIES:
        city = city_rows.get(city_name)
        if not city:
            continue
        db.add(CatalogActivity(
            city_id=city.id, name=activity_name, category=category,
            typical_cost=cost, description=description,
        ))
    db.commit()


# (title, body, city, country, category)
COMMUNITY_POSTS = [
    (
        "5 days in Goa without breaking the bank",
        "Stayed in a beach hut near Anjuna for ₹800/night, rented a scooter for the whole "
        "trip, and still had money left over for a sunset cruise. Beach shacks are way "
        "cheaper than the resort restaurants -- ask any local which one they eat at.",
        "Goa", "India", "tip",
    ),
    (
        "Sunrise trek up Mount Batur was worth the 3am wake-up",
        "Our guide got us to the summit right as the sky turned orange over the crater lake. "
        "Bring a jacket, it's colder than you'd expect for Bali. Breakfast at the top (eggs "
        "steamed in the volcanic vents!) was a nice touch.",
        "Bali", "Indonesia", "story",
    ),
    (
        "Amber Fort at opening time > any other time",
        "Went right when it opened at 8am and had entire courtyards to ourselves for photos. "
        "By 10am it's shoulder to shoulder with tour groups. Elephant ride up is fun but the "
        "jeep is faster if you're short on time.",
        "Jaipur", "India", "tip",
    ),
    (
        "TeamLab in Tokyo is unlike anything I've seen",
        "Spent almost 3 hours just wandering the rooms. Wear something you don't mind getting "
        "a little wet in the water room. Book tickets at least a week ahead, it sells out.",
        "Tokyo", "Japan", "review",
    ),
    (
        "Desert safari in Dubai: is it worth it?",
        "Dune bashing was more intense than I expected -- if you get carsick, sit up front. "
        "The camp dinner + BBQ afterward was honestly the best part, live music and all.",
        "Dubai", "UAE", "review",
    ),
]


def seed_community_posts(db: Session) -> None:
    """Demo content for the Community tab so a fresh install doesn't demo
    with an empty feed. Attaches posts to whichever user was created first
    (normally the admin from first-time setup), so this quietly no-ops on
    the very first boot (no users yet) and fills in on the next restart."""
    if db.query(CommunityPost).first():
        return  # already seeded

    author = db.query(User).order_by(User.id).first()
    if not author:
        return  # no users yet -- picked up automatically on a later restart

    for title, body, city, country, category in COMMUNITY_POSTS:
        db.add(CommunityPost(
            user_id=author.id, title=title, body=body,
            city=city, country=country, category=category,
        ))
    db.commit()