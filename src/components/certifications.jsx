import PropTypes from 'prop-types';
import SectionTable from './section-table';

function certificationDateRange(entry) {
    if (entry.issueDate && entry.expiryDate) return `${entry.issueDate} – ${entry.expiryDate}`;
    return entry.issueDate || entry.expiryDate;
}

function hasCertificationDetails(entry) {
    return [
        entry.name,
        entry.issuer,
        entry.issueDate,
        entry.expiryDate,
        entry.credentialId,
        entry.credentialUrl,
    ].some(Boolean);
}

function CertificationRow({ entry }) {
    const dates = certificationDateRange(entry);

    return (
        <tr>
            {dates && <th className="date" scope="row">{dates}</th>}
            <td className="data" colSpan={dates ? undefined : 2}>
                {entry.name && <span className="experience">{entry.name}</span>}
                {entry.issuer && <div>{entry.issuer}</div>}
                {entry.credentialId && <div>Credential ID: {entry.credentialId}</div>}
                {entry.credentialUrl && <div>{entry.credentialUrl}</div>}
            </td>
        </tr>
    );
}
CertificationRow.propTypes = { entry: PropTypes.object.isRequired };

export default function Certifications({ entries }) {
    const visibleEntries = entries.filter(hasCertificationDetails);

    return (
        <SectionTable title="Certifications" emptyMessage="No certifications added yet.">
            {visibleEntries.map((entry) => <CertificationRow key={entry.id} entry={entry} />)}
        </SectionTable>
    );
}
Certifications.propTypes = { entries: PropTypes.arrayOf(PropTypes.object).isRequired };
