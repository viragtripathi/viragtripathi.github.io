"""Python essentials · Virag Tripathi

Run all the examples with Python 3.10 or newer.
    python3 python-essentials.py

Run one example by its ID or check that the originals still match.
    python3 python-essentials.py values
    python3 python-essentials.py --list
    python3 python-essentials.py --check

© 2026 Virag Tripathi. All rights reserved.
https://viragtripathi.github.io/licensing.html
"""
import argparse
from contextlib import redirect_stdout
import io


# 01 · First steps · Values and types [values]
# A value’s type tells Python how to use it. Try multiplying the text “3” and the
# number 3 by the same amount.
# Use type(value).__name__ to check what you received from a form or a spreadsheet.
# Digits inside quotes are text. Multiplying a string by an integer repeats it.
# Try it. Change boxes to "4". Predict both products and whether the boxes still fit
# the 5 kg limit.
# int() converts the string to a whole number. Each box weighs 1.5 kg, a float. The
# comparison gives a Boolean, True or False. Four boxes weigh 6 kg, so fits becomes
# False.
def example_values():
    boxes = "3"
    count = int(boxes)
    weight = 1.5
    fits = count * weight <= 5

    print(boxes * 2, count * 2)
    print(count * weight, fits)
    print(type(boxes).__name__, type(count).__name__)


# 02 · First steps · Format a message with f-strings [f-strings]
# An f-string lets you put a calculation inside a message. Turn a quiz score into a
# progress report.
# Put a format such as .0% after the colon inside the braces to show a fraction as a
# whole percentage.
# The % format already multiplies by 100. Doing it twice turns 75% into 7500%.
# Try it. Change correct to 7 and .0% to .1%. What does the extra digit reveal?
# The f before the opening quote tells Python to evaluate what’s inside each pair of
# braces. Seven out of eight displays as 87.5% with one decimal place. Formatting
# leaves score unchanged.
def example_f_strings():
    name = "Ari"
    correct = 6
    total = 8
    score = correct / total

    print(f"{name} got {correct} of {total} right.")
    print(f"Score: {score:.0%}")


# 03 · First steps · Functions and truthiness [functions]
# A function gives a reusable name to a task. Make one that decides what to print on a
# visitor’s badge.
# Use return to give the result back to the caller. That way another function can use
# it too.
# A space counts as text. Call strip() before testing whether a name is empty.
# Try it. Try badge("0") and badge(""). Which visitor gets the guest badge?
# Truthiness is how a value behaves in a condition. Empty strings, empty lists, the
# number zero and None count as false. The string "0" has one character, so it counts
# as true.
def example_functions():
    def badge(name):
        clean = name.strip()
        if clean:
            return clean
        return "Guest"

    print(badge("  Maya "))
    print(badge("   "))


# 04 · First steps · Copy a list before changing it [mutability]
# A list is mutable, which means you can change it in place. See what happens when two
# people share a packing list.
# Use .copy() when you need your own version of a flat list. A tuple is useful when
# the items should stay in fixed positions.
# A shallow copy still shares any lists nested inside it.
# Try it. Replace mine = packing.copy() with mine = packing. Where does the book
# appear now?
# Assignment gives the same list another name. With a copy, the tent goes on the
# shared list and the book goes on yours. Without a copy, all three names point to one
# list.
def example_mutability():
    packing = ["map", "water"]
    shared = packing
    mine = packing.copy()

    shared.append("tent")
    mine.append("book")
    print(packing)
    print(mine)


# 05 · Everyday collections · Take a slice of a sequence [slices]
# A slice picks part of a list or string. Pull the latest readings from a week of step
# counts.
# Use items[-3:] for up to three recent values. It also works when there are fewer
# than three.
# The stop position is excluded. A slice from index 1 to 4 includes positions 1, 2 and
# 3.
# Try it. Replace steps[::2] with steps[::-1]. Add print(steps) to check whether the
# original changed.
# The three parts are start, stop and step. Counting starts at zero. A step of 2 takes
# every other item. A step of −1 with both ends blank makes a reversed copy.
def example_slices():
    steps = [3200, 4100, 5200, 3800, 4600]

    print(steps[1:4])
    print(steps[-3:])
    print(steps[::2])


# 06 · Everyday collections · Unpack a route into names [unpacking]
# Unpacking assigns several values in one line. Name the start and finish of a trip
# and collect the stops in between.
# Use one starred name, such as *stops, to collect any number of extra values in a
# list.
# Each unstarred name needs a value. A route with only one place cannot fill both
# start and finish.
# Try it. Try route = ("Home", "Pool"). What value does stops get?
# The route is a tuple, an ordered collection whose slots you can’t replace. The star
# collects the middle places, even if that leaves an empty list. The last assignment
# swaps two names.
def example_unpacking():
    route = ("Home", "Library", "Park", "Pool")
    start, *stops, finish = route

    print(start, "to", finish)
    print(stops)
    start, finish = finish, start
    print("Return from", start)


# 07 · Everyday collections · Look up a value in a dictionary [dictionaries]
# A dictionary pairs each key with a value. Use fruit names as keys and stock counts
# as values.
# Use .get(key, fallback) for an optional key. Use key in stock to check whether it
# exists.
# A count of zero is a real answer. Writing stock.get(fruit) or "unknown" would hide
# it.
# Try it. Add stock["lime"] = 0 before the print calls. Predict which two lines will
# change.
# The plum key exists, so get returns zero. The lime key is missing, so get returns
# the fallback without adding it. Once you add the key, the last two answers become 0
# and True.
def example_dictionaries():
    stock = {"pear": 4, "plum": 0}
    stock["pear"] += 1

    print(stock["pear"])
    print(stock.get("plum", "unknown"))
    print(stock.get("lime", "unknown"))
    print("lime" in stock)


# 08 · Everyday collections · Tally votes with Counter [counter]
# Counter is a dictionary designed for counting. Find the most popular snack without
# writing a counting loop.
# Use most_common(2) to get the top two choices and their counts as pairs.
# Counter treats "Pear" and "pear" as different votes. Normalize the spelling first if
# case doesn’t matter.
# Try it. Add one more Apple vote with a capital A. Which fruit comes first in the
# tie?
# lower() makes the case consistent and split() separates words. Counter returns zero
# for a missing item. In a tie, most_common lists the choice seen first, so pear stays
# first.
def example_counter():
    from collections import Counter

    votes = "pear apple pear plum apple pear"
    counts = Counter(votes.lower().split())

    print(counts.most_common(2))
    print(counts["peach"])


# 09 · Loops and shortcuts · Pair and number items with zip and enumerate [enumerate-zip]
# Use zip to pair each runner with a time. Wrap it in enumerate to number the rows of
# a results board.
# Set start=1 for numbers people will read. Use strict=True when both lists must have
# the same length.
# By default zip stops when the shorter list runs out. An extra runner could disappear
# from the results.
# Try it. Remove 18 from seconds and run the loop. Then remove strict=True and compare
# what happens to Sam.
# Each trip through the loop gives you a row number and a pair. With strict=True, zip
# raises ValueError when it reaches the missing time. Without it, the loop quietly
# ends after Leo.
def example_enumerate_zip():
    runners = ["Mia", "Leo", "Sam"]
    seconds = [15, 17, 18]

    pairs = zip(runners, seconds, strict=True)
    for row, (name, time) in enumerate(pairs, start=1):
        print(f"{row}. {name} ran in {time}s")


# 10 · Loops and shortcuts · Filter and transform with a comprehension [comprehensions]
# A list comprehension builds a list from a loop in one expression. Clean up a sign-up
# sheet and skip blank names.
# Use set(names) to keep only unique names when their order doesn’t matter.
# A set has no guaranteed display order. Sort it before showing the result to someone.
# Try it. Change if s.strip() to if s. Which blank entry sneaks through?
# Read from the for clause. For each entry, test whether any characters remain after
# trimming spaces, then save the trimmed name. Testing the raw text lets a spaces-only
# entry through.
def example_comprehensions():
    entries = [" Mia ", "", "Leo", "Mia", "  "]
    names = [s.strip() for s in entries if s.strip()]

    print(names)
    print(sorted(set(names)))


# 11 · Loops and shortcuts · Choose a sorting key [sorting]
# A sorting key tells Python what to compare. Rank players by points while keeping
# each score attached to the right person.
# Use sorted() for a new list and list.sort() to rearrange an existing list in place.
# list.sort() returns None. Assigning its result back to the list name loses your
# reference to the list.
# Try it. Change the key to lambda p: p[0] and remove reverse=True. Who comes second
# now?
# lambda creates a small function. Here it picks the score at index 1. reverse=True
# puts higher scores first. Python’s sort is stable, so tied players keep their
# original order.
def example_sorting():
    players = [("Ari", 8), ("Zoe", 9), ("Max", 9)]
    ranked = sorted(players, key=lambda p: p[1], reverse=True)

    print(ranked)
    print("First signup:", players[0][0])


# 12 · Loops and shortcuts · Generate one result at a time [generators]
# A generator produces values as you ask for them. Hand out ticket numbers without
# building a list of every ticket in advance.
# Use next(tickets, "Sold out") for a fallback when there are no more tickets.
# A generator runs through its values once. Calling list() on it uses up all the
# remaining values.
# Try it. Replace list(tickets) with next(tickets) in the second print call. What will
# the last line say?
# yield hands back one number and pauses the function. The next request resumes it.
# The original code uses up tickets 2 and 3 together. Asking for just one leaves 3 for
# the final call.
def example_generators():
    def ticket_numbers():
        for number in range(1, 4):
            yield number

    tickets = ticket_numbers()
    print(next(tickets))
    print(list(tickets))
    print(next(tickets, "Sold out"))


# 13 · Reliable code · Give each call a fresh default [defaults]
# A default argument is the value a function uses when you leave an input out. Make
# sure each new shopper starts with a fresh basket.
# Use None to mean “no basket supplied” and create the list inside the function.
# Python creates a default list such as basket=[] once when it defines the function.
# Later calls can inherit earlier items.
# Try it. Change the default to basket=[] and run both calls. Does the second shopper
# get only tea?
# With None, each call that omits the basket creates its own list. With [] as the
# default, both calls append to the same list. Checking is None also respects an empty
# basket passed in by a shopper.
def example_defaults():
    def add(item, basket=None):
        if basket is None:
            basket = []
        basket.append(item)
        return basket

    print(add("rice"))
    print(add("tea"))


# 14 · Reliable code · Catch a specific exception [exceptions]
# An exception signals that an operation failed. Keep adding valid step counts when a
# tracker sends a missing reading.
# Keep the try block small so you know which operation could have failed.
# A bare except can hide unrelated bugs. Catch the error you know how to handle.
# Try it. Add "12.5" and " 30 " to the readings. Which one contributes to the total?
# int() accepts surrounding spaces but can’t read a decimal point in a string. It
# raises ValueError for "12.5". The handler reports the bad reading and continue moves
# to the next one.
def example_exceptions():
    readings = ["125", "offline", "75"]
    total = 0
    for text in readings:
        try:
            steps = int(text)
        except ValueError:
            print("Skipped", text)
            continue
        total += steps
    print("Total", total)


# 15 · Reliable code · Let with handle cleanup [context-managers]
# A context manager handles setup and cleanup around a block of code. Practice reading
# a short note from memory.
# StringIO lets you test code that reads text without creating a file on disk.
# The stream is closed when you leave the with block. Save any text you’ll need later
# before you leave.
# Try it. Read a second line inside the block and print both lines after it ends.
# Each readline() moves to the next line. The with block closes this stream on exit,
# even if an exception occurs. The text you already read remains available.
def example_context_managers():
    from io import StringIO

    note = "Bring a map\nPack water\n"
    with StringIO(note) as stream:
        first = stream.readline().strip()
        print("Closed inside?", stream.closed)

    print(first)
    print("Closed after?", stream.closed)


# 16 · Reliable code · Test the edge with assert [tests]
# An assertion checks that a condition is true. Test a free-shipping rule just below,
# at and just above its cutoff.
# Use an f-string like f"{total=}" to include both the variable name and its value in
# a failure message.
# Python can skip assertions when run with optimization. Use ordinary checks for real
# orders and reserve assert for tests and debugging.
# Try it. Change >= to >. Which order fails first? Read the message, then fix the
# rule.
# An order of exactly 25 qualifies. Using > excludes it, so the assertion raises
# AssertionError with total=25 and actual=False. Testing only 24 and 26 would miss
# that bug.
def example_tests():
    def ships_free(total):
        return total >= 25

    cases = [(24, False), (25, True), (26, True)]
    for total, expected in cases:
        actual = ships_free(total)
        assert actual == expected, f"{total=}, {actual=}"
        print("Passed", total)


LABS = {
    'values': ('Values and types', example_values, '33 6\n4.5 True\nstr int\n'),
    'f-strings': ('Format a message with f-strings', example_f_strings, 'Ari got 6 of 8 right.\nScore: 75%\n'),
    'functions': ('Functions and truthiness', example_functions, 'Maya\nGuest\n'),
    'mutability': ('Copy a list before changing it', example_mutability, "['map', 'water', 'tent']\n['map', 'water', 'book']\n"),
    'slices': ('Take a slice of a sequence', example_slices, '[4100, 5200, 3800]\n[5200, 3800, 4600]\n[3200, 5200, 4600]\n'),
    'unpacking': ('Unpack a route into names', example_unpacking, "Home to Pool\n['Library', 'Park']\nReturn from Pool\n"),
    'dictionaries': ('Look up a value in a dictionary', example_dictionaries, '5\n0\nunknown\nFalse\n'),
    'counter': ('Tally votes with Counter', example_counter, "[('pear', 3), ('apple', 2)]\n0\n"),
    'enumerate-zip': ('Pair and number items with zip and enumerate', example_enumerate_zip, '1. Mia ran in 15s\n2. Leo ran in 17s\n3. Sam ran in 18s\n'),
    'comprehensions': ('Filter and transform with a comprehension', example_comprehensions, "['Mia', 'Leo', 'Mia']\n['Leo', 'Mia']\n"),
    'sorting': ('Choose a sorting key', example_sorting, "[('Zoe', 9), ('Max', 9), ('Ari', 8)]\nFirst signup: Ari\n"),
    'generators': ('Generate one result at a time', example_generators, '1\n[2, 3]\nSold out\n'),
    'defaults': ('Give each call a fresh default', example_defaults, "['rice']\n['tea']\n"),
    'exceptions': ('Catch a specific exception', example_exceptions, 'Skipped offline\nTotal 200\n'),
    'context-managers': ('Let with handle cleanup', example_context_managers, 'Closed inside? False\nBring a map\nClosed after? True\n'),
    'tests': ('Test the edge with assert', example_tests, 'Passed 24\nPassed 25\nPassed 26\n'),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__,
                                    formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("ids", nargs="*", help="Lab IDs to run. Defaults to all labs.")
    parser.add_argument("--list", action="store_true", help="Show the lab directory.")
    parser.add_argument("--check", action="store_true", help="Compare with the original output.")
    args = parser.parse_args()
    if args.list:
        for key, (title, _, _) in LABS.items():
            print(f"{key:25} {title}")
        return
    selected = args.ids or list(LABS)
    for key in selected:
        if key not in LABS:
            parser.error(f"Unknown lab {key!r}. Use --list to see available IDs.")
    for key in selected:
        title, run, expected = LABS[key]
        print(f"\n{title} [{key}]")
        if args.check:
            with redirect_stdout(io.StringIO()) as capture:
                run()
            if capture.getvalue() != expected:
                raise SystemExit(f"Output changed for {key}. Received {capture.getvalue()!r}")
            print("Output matches.")
        else:
            run()


if __name__ == "__main__":
    main()
