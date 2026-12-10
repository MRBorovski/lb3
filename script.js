const satellites = {};

const layout = {

    paper_bgcolor: "#111",
    plot_bgcolor: "#111",

    font: {
        color: "white"
    },

    xaxis: {
        range: [0, 100],
        title: "X (км)"
    },

    yaxis: {
        range: [0, 100],
        title: "Y (км)"
    }
};

Plotly.newPlot(
    "plot",
    [],
    layout
);

const socket = new WebSocket(
    "ws://localhost:21701"
);

socket.onopen = () => {

    document.getElementById(
        "status"
    ).textContent =
        "Підключено до GPS емулятора";
};

socket.onmessage = (event) => {

    const data =
        JSON.parse(event.data);

    const distance =
        300 *
        (
            data.receivedAt
            -
            data.sentAt
        );

    satellites[data.id] = {

        x: data.x,
        y: data.y,

        r: distance,

        receivedAt:
            data.receivedAt
    };

    calculatePosition();
};

function calculatePosition() {

    const sats =
        Object.values(
            satellites
        );

    if (sats.length < 3) {
        return;
    }

    const times =
        sats.map(
            s => s.receivedAt
        );

    const spread =
        Math.max(...times)
        -
        Math.min(...times);

    if (spread > 500) {

        document
            .getElementById(
                "status"
            )
            .textContent =
            "Завеликий розкид часу";

        return;
    }

    const s1 = sats[0];
    const s2 = sats[1];
    const s3 = sats[2];

    const A =
        2 * (s2.x - s1.x);

    const B =
        2 * (s2.y - s1.y);

    const C =
        s1.r ** 2
        -
        s2.r ** 2
        -
        s1.x ** 2
        +
        s2.x ** 2
        -
        s1.y ** 2
        +
        s2.y ** 2;

    const D =
        2 * (s3.x - s2.x);

    const E =
        2 * (s3.y - s2.y);

    const F =
        s2.r ** 2
        -
        s3.r ** 2
        -
        s2.x ** 2
        +
        s3.x ** 2
        -
        s2.y ** 2
        +
        s3.y ** 2;

    const denominator =
        E * A
        -
        B * D;

    if (
        Math.abs(
            denominator
        ) < 0.0001
    ) {
        return;
    }

    const analyticalX =
        (
            C * E
            -
            F * B
        )
        /
        denominator;

    const analyticalY =
        (
            C * D
            -
            A * F
        )
        /
        (
            B * D
            -
            A * E
        );

    const numerical =
        numericalMethod(
            analyticalX,
            analyticalY,
            sats
        );

    draw(
        sats,
        analyticalX,
        analyticalY,
        numerical.x,
        numerical.y
    );
}

function numericalMethod(
    startX,
    startY,
    sats
) {

    let x = startX;
    let y = startY;

    const step = 0.01;

    for (
        let i = 0;
        i < 100;
        i++
    ) {

        let gradX = 0;
        let gradY = 0;

        for (
            const sat
            of sats
        ) {

            const dx =
                x - sat.x;

            const dy =
                y - sat.y;

            const distance =
                Math.sqrt(
                    dx * dx
                    +
                    dy * dy
                );

            const error =
                distance
                -
                sat.r;

            gradX +=
                2 *
                error *
                dx /
                distance;

            gradY +=
                2 *
                error *
                dy /
                distance;
        }

        x -= step * gradX;
        y -= step * gradY;
    }

    return {
        x,
        y
    };
}

function draw(
    sats,
    analyticalX,
    analyticalY,
    numericalX,
    numericalY
) {

    const satelliteTrace = {

        x:
            sats.map(
                s => s.x
            ),

        y:
            sats.map(
                s => s.y
            ),

        mode: "markers",

        type: "scatter",

        name: "Супутники",

        marker: {
            color: "blue",
            size: 12
        }
    };

    const analyticalTrace = {

        x: [analyticalX],
        y: [analyticalY],

        mode: "markers",

        type: "scatter",

        name: "Аналітичний",

        marker: {
            color: "red",
            size: 14
        }
    };

    const numericalTrace = {

        x: [numericalX],
        y: [numericalY],

        mode: "markers",

        type: "scatter",

        name: "Чисельний",

        marker: {
            color: "lime",
            size: 14
        }
    };

    Plotly.react(
        "plot",
        [
            satelliteTrace,
            analyticalTrace,
            numericalTrace
        ],
        layout
    );
}
