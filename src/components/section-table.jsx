import { Children } from "react";
import PropTypes from "prop-types";

export default function SectionTable({ title, emptyMessage, children }) {
    return (
        <table>
            <caption className="visuallyHidden">{title}</caption>
            <tbody>
                <tr className="sectionTitleRow">
                    <th className="title" colSpan={2}>{title}</th>
                </tr>
                {Children.count(children) > 0 ? children : (
                    <tr className="emptyStateRow">
                        <td className="data" colSpan={2}>{emptyMessage}</td>
                    </tr>
                )}
            </tbody>
        </table>
    );
}

SectionTable.propTypes = {
    title: PropTypes.string.isRequired,
    emptyMessage: PropTypes.string.isRequired,
    children: PropTypes.node,
};
